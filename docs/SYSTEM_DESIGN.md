# Senior System Design Playbook — Learned from Your Marketplace

> Every topic here is anchored to **your actual code** in `Freelancing_Service/` and `freelancing-frontend/`. No abstract textbook fluff: you'll see what the codebase does today, what breaks under real load, multiple solutions compared side by side, hidden side effects, and when a senior engineer actually upgrades.

## How to Study Each Topic
1. **Read the "Your turn" prompt first** before peeking at the comparison table.
2. Answer out loud or in notes:
   - What can break?
   - Two possible fixes?
   - What does each fix cost (complexity, latency, memory, failure modes)?
3. Compare your answer with the trade-off table, the real code findings, and the upgrade path.
4. Keep a rule of thumb: **do not add infrastructure (Redis, Kafka, Elasticsearch) until you can point to the exact metric or bug forcing it.**

---

## Topic 0 — Concurrency: Stopping Two Proposals from Being Accepted for One Job

**Where in your code:**
- `ProposalService.acceptProposal()` (`Freelancing_Service/src/main/java/com/marketplace/proposal/ProposalService.java`)
- `JobRepository.findByIdForUpdate()` (`@Lock(LockModeType.PESSIMISTIC_WRITE)`)

**What breaks without protection:**
Two requests (`accept(proposalA)` and `accept(proposalB)`) both read `job.status == OPEN`, both pass `findAcceptedProposalByJob(...).isPresent() == false`, and both mark their proposal `ACCEPTED`. Now one job has two hired freelancers.

**Solutions compared:**

| Solution | How it works | Pros | Cons / Side effects | Best when |
|---|---|---|---|---|
| **Pessimistic lock (`SELECT ... FOR UPDATE`)** *(yours today)* | Locks the `jobs` row until the `@Transactional` commits. Second request blocks and re-reads updated state. | Simple, strong guarantee, avoids retry logic for callers, easy to reason about in PostgreSQL. | Contention: waiters hold DB connections (painful with small pools like Neon's `maximum-pool-size=5`); slow work inside the transaction blocks everyone; locking tables in inconsistent order causes deadlocks. | Low–medium contention on the same row; transactions are short and local. |
| **Optimistic lock (`@Version`)** | Adds a `version` column. `UPDATE jobs SET ..., version = version + 1 WHERE id = ? AND version = ?`. Loser updates 0 rows and gets `OptimisticLockException`. | No blocking/waiting while reading; scales better when conflicts are rare. | Loser fails unless you add retry logic or return `409 Conflict` to the UI; high contention causes retry storms. | Rare conflicts, longer user workflows (e.g. editing a job description). |
| **PostgreSQL partial unique index** | `CREATE UNIQUE INDEX uq_one_accepted_per_job ON proposals(job_id) WHERE status = 'ACCEPTED';` | Enforced by the DB itself regardless of bugs, scripts, or extra app servers. Zero application lock logic required. | Covers **only** this invariant; throws a constraint violation you must translate to `409`; must be dropped/changed if you later add multi-hire jobs. | **Always** add as a defense-in-depth safety net for hard business invariants. |
| **Serializable isolation (`SERIALIZABLE`)** | DB tracks read/write dependencies and aborts one conflicting transaction (`40001`). | Protects complex multi-row invariants you didn't anticipate. | Requires retry loops on every affected call site; higher abort rates and CPU overhead under contention. | Complex financial invariants that cannot be expressed as a row lock or unique index. |

**Senior recommendation for this repo:**
Keep `findByIdForUpdate` **and** add the partial unique index in a Flyway migration (`V5__...sql`) as a database-level safety net. Keep `acceptProposal` short — never call an external HTTP API while holding a row lock.

**Hidden side effect to watch:**
Deadlock ordering! Always lock parent before child (`Job` -> `Proposal`, `Contract` -> `Milestone`). If Thread A locks `Proposal` then `Job`, while Thread B locks `Job` then `Proposal`, PostgreSQL aborts one with a deadlock error.

**Bonus bug spotted & fixed in your repo (`PaymentService.withdraw`, `T-004`):**
`withdraw()` originally read all `ledger_entries` for a user and checked `amount <= available` with **no lock**, allowing two simultaneous `POST /api/payments/withdraw` calls with different `Idempotency-Key`s to double-spend. **Fixed:** `withdraw()` now locks the user row via `UserRepository.findByIdForUpdate` inside the transaction.

---

## Topic 1 — Duplicate Payments & Webhooks (Idempotency)

> **Your turn:** Razorpay sends the exact same `payment.captured` webhook twice, at the exact same moment — while the browser is also hitting `POST /api/payments/escrow/{id}/verify`. What could break, and how would you stop it?

**Where in your code:**
- `PaymentService.initiateEscrowPayment()`, `verifyEscrowPayment()`, `handleRazorpayWebhook()`, `completeEscrowFunding()`
- `LedgerEntry` (`idempotency_key UNIQUE`, `provider_reference`)

**What already goes right in your code:**
- HMAC-SHA256 verification uses `MessageDigest.isEqual(...)` (constant-time compare, prevents timing attacks).
- `completeEscrowFunding` checks `ledgerRepository.findByIdempotencyKey("escrow-hold-" + contract.getId())` AND `contract.getEscrowFunded()`, backed by `UNIQUE` constraint on `ledger_entries.idempotency_key`.
- `verifyEscrowPayment` and `handleRazorpayWebhook` both lock the `Contract` row (`contractRepository.findByIdForUpdate`).

**What can still break / subtle senior-level bugs in your code:**
1. **Holding a DB lock during an external HTTP call *(fixed in `T-106`)*:** In `verifyEscrowPayment()`, `contractRepository.findByIdForUpdate(contractId)` originally ran **before** `razorpayGateway.fetchPayment(paymentId)`! With `maximum-pool-size=5`, 5 slow payment calls could freeze the **entire app**. **Fixed:** runs with `TxType.NOT_SUPPORTED`, validates ownership/HMAC in a short read, calls `fetchPayment()` **outside** any DB lock/connection (with 5s/10s HTTP timeouts), then locks `Contract` only for the short ledger write.
2. **Webhook retry storm on `UNIQUE` race:** If two webhooks race past `findByIdempotencyKey` (only possible if the row lock weren't held, or across unrelated keys), the loser gets `DataIntegrityViolationException`. Always decide whether duplicate means `200 OK` (yes for webhooks — otherwise Razorpay keeps retrying for 24h!).
3. **Forged / replayed events & amount mismatch:** Already checked (`toPaise(contract.getTotalAmount()) != amountPaise` and currency check). Also store `event_id` (or `provider_reference`) if handling multiple event types (e.g., `payment.captured`, `refund.processed`).
4. **Partial-release & fee bugs *(fixed in `T-004`, `T-005`)*:** Idempotency protects *double execution*, not *wrong math*. `ContractService.recordMilestoneRelease()` now deducts the 10% `PLATFORM_FEE` on each release (reconciling `0.01` rounding drift on the final unpaid milestone) and credits net `MILESTONE_RELEASE`. `resolveDispute(CANCELLED)` computes refundable escrow strictly via `computeLedgerRefundable()` (`min(amountInEscrow, COMPLETED ESCROW_HOLD - MILESTONE_RELEASE - PLATFORM_FEE - REFUND)`), so released money and fees are never refunded even if a cached column goes stale.

**Solutions compared:**

| Solution | How it works | Pros | Cons / Side effects |
|---|---|---|---|
| **Unique `idempotency_key` in DB** *(yours)* | Every side effect gets a deterministic key (`escrow-hold-{contractId}`, `milestone-release-{milestoneId}`). DB rejects duplicates. | Rock-solid, durable across restarts, no extra infra. | Requires careful key design; client-generated keys (`Idempotency-Key` header) need expiry/scoping per user + payload hash. |
| **Redis `SET key NX EX`** | First request wins a temporary lock/marker in Redis. | Very fast, offloads DB. | **Unsafe as the only guard** for money (Redis eviction/failover loses keys). Use only as a fast pre-filter, never instead of DB uniqueness. |
| **Webhook inbox table** | Persist raw webhook `(event_id UNIQUE, payload, status='PENDING')`, return `200 OK` fast, process asynchronously. | Fast ACK to Razorpay; full audit trail & manual replay; survives crashes. | Adds worker/retry complexity and eventual consistency (UI polls or listens on WebSocket). |

**When to upgrade:** Move `razorpayGateway.fetchPayment` outside the DB transaction **now** (zero new infra, prevents pool exhaustion). Add a webhook inbox table once you process multiple async webhook types or see slow webhook ACKs.

---

## Topic 2 — Dual Writes: DB Saved, But Chat Broadcast or Email Failed (Outbox Pattern)

> **Your turn:** A user sends a contract chat message. PostgreSQL commits the message, then the WebSocket send throws or the server crashes right between the two lines. Or a user registers, the DB saves the verification token, and the email server is down. What breaks, and how do you fix it?

**Where in your code:**
- `ContractService.sendMessage()` saves `ContractMessage` and immediately calls `messagingTemplate.convertAndSend(...)` **inside `@Transactional`**.
- `AuthService.register()` and `createPasswordResetToken()` save tokens to DB with no mail sending wired yet.

**What breaks right now (two failure modes):**
1. **Ghost broadcast (rollback after send):** `convertAndSend` executes *before* the DB transaction commits. If a constraint or exception triggers a rollback right after, the other user saw a message in real time that vanished on refresh.
2. **Silent loss (crash after commit):** Transaction commits, pod restarts before `convertAndSend` (or SMTP call) finishes. The sender thinks it worked; the recipient never gets notified.

**Solutions compared:**

| Solution | How it works | Pros | Cons / Side effects |
|---|---|---|---|
| **`@TransactionalEventListener(AFTER_COMMIT)`** | Publish a Spring event in the service; listener sends WS message / email **only after** DB commit succeeds. | Fixes ghost broadcasts with ~10 lines of code; zero new tables or workers. | Still loses the message if the JVM crashes between DB commit and the listener running. |
| **Transactional Outbox table** | Insert the domain row AND an `outbox_events` row (`PENDING`) in the **same** DB transaction. A background poller (`@Scheduled` or Debezium CDC) reads pending rows, publishes to WS/SMTP/queue, and marks `SENT` (with retry + dead-letter). | **At-least-once delivery** guaranteed even across crashes; clean audit trail; decouples slow SMTP/HTTP from user requests. | Consumers **must be idempotent** (a retry can send twice); slight delivery delay (polling interval, e.g. 1–5s); requires cleanup/archiving of old `SENT` rows. |
| **2-Phase Commit (2PC / XA)** | Coordinate DB + message broker in one distributed transaction. | Strong atomicity in theory. | Poor performance, blocks on failures, unsupported by most HTTP APIs (SMTP, Razorpay, WebSockets). Avoid. |

**Senior recommendation:**
- For **chat broadcast**: first move `convertAndSend` to `AFTER_COMMIT` (prevents ghost messages immediately). Remember chat is **already persisted in PostgreSQL**, so on reconnect the client fetches missed messages via `GET /api/contracts/{id}/messages?afterId=...`.
- For **email (password reset, verification, payment receipts)**: use a **Transactional Outbox** table (`outbox_events`) + a `@Scheduled` worker with exponential backoff and a max-retry alert. Never call SMTP synchronously inside a registration/payment transaction.

---

## Topic 3 — Balance Calculation as the Ledger Grows

> **Your turn:** Today `PaymentService.withdraw()` fetches every `LedgerEntry` row for a user into Java memory and sums them. What happens when a top freelancer has 50,000 ledger rows? How do you fix it without losing ledger accuracy?

**Where in your code:**
- `PaymentService.withdraw()` calls `ledgerRepository.findByUserIdOrderByCreatedAtDesc(freelancerId)` and streams in Java to compute `released - withdrawn`.
- `LedgerEntryRepository` has no aggregate query yet.

**What breaks:**
- **Memory & latency:** Loading 50,000 entity objects per withdrawal blows GC/heap and saturates DB bandwidth.
- **Correctness / race:** Summing in Java without locking lets two withdrawals race and double-spend.
- **Ledger design limit still in your repo:** `LedgerEntry` now records net `MILESTONE_RELEASE` + `PLATFORM_FEE` (`T-004`), but still uses `contract_id NOT NULL` (so `withdraw()` awkwardly attaches a withdrawal to whichever contract happened to be first in `entries`!) and is single-entry rather than balanced double-entry.

**Solutions compared:**

| Solution | How it works | Pros | Cons / Side effects |
|---|---|---|---|
| **SQL `SUM(...)` aggregate query** | `SELECT COALESCE(SUM(CASE ...), 0) FROM ledger_entries WHERE user_id = ?` with index `(user_id, status, entry_type)`. | Zero schema change; constant memory in Java; exact to the paise. | Still scans all rows for that user (fast up to tens of thousands of rows with a covering index, slower at millions). |
| **Materialized `wallets` balance row (updated atomically in same TX)** | Maintain `wallets(user_id PK, available, pending, updated_at)` updated **in the same transaction** as every ledger insert, locked with `FOR UPDATE`. | `O(1)` balance reads & atomic lock point (fixes withdrawal double-spend cleanly!). | Must never update `wallets` without a matching `ledger_entries` row; add a nightly reconciliation job comparing `wallets.available` vs `SUM(ledger_entries)` and alerting on any drift. |
| **Periodic snapshot / checkpoint** | Store closing balance at end of each month; query `last_snapshot + SUM(entries since snapshot)`. | Keeps ledger pure & append-only; bounds scan size to one month. | Slightly more query logic; still needs a lock row for concurrent withdrawals. |

**Senior golden rule for money:**
1. **The ledger is the source of truth** (append-only; never `UPDATE`/`DELETE` a posted entry — fix mistakes with a reversing entry).
2. **`wallets` is a cache/projection** updated transactionally with the ledger.
3. **Never use `float`/`double`** (`BigDecimal` with explicit scale & `RoundingMode.HALF_UP` — or store integer minor units like paise).
4. **Reconcile daily:** any non-zero difference between `SUM(ledger)` and `wallet` is a Sev-1 alert.

---

## Topic 4 — Scaling WebSocket Chat Across Several Servers

> **Your turn:** Your Render deployment scales from 1 backend instance to 3. Client A connects to Server 1; Freelancer B connects to Server 2. Client A sends a message (`POST /api/contracts/12/messages`) handled by Server 3. Who gets the message?

**Where in your code:**
- `WebSocketConfig.java` uses `registry.enableSimpleBroker("/topic")`.
- `WebSocketAuthChannelInterceptor.java` authenticates JWT on `CONNECT` and checks DB ownership on `SUBSCRIBE`/`SEND`.
- `freelancing-frontend/src/api/stompClient.js` connects to `/ws`.

**What breaks:**
`enableSimpleBroker` stores subscriptions **in the JVM memory of a single server**. Server 3 calls `convertAndSend("/topic/contracts/12/messages", saved)` and only notifies sockets connected to **Server 3**. Client A (Server 1) and Freelancer B (Server 2) get **nothing**!

**Solutions compared:**

| Solution | How it works | Pros | Cons / Side effects |
|---|---|---|---|
| **Single server (today)** | In-memory simple broker. | Zero infra; simple; handles hundreds to a few thousand concurrent sockets on one box. | Zero horizontal scaling; restart drops all connections. |
| **Sticky sessions only** | Load balancer pins a user's TCP connection to one server. | Fixes reconnects/SockJS handshake only. | **Does NOT solve cross-server fan-out** between Client A (Server 1) and Freelancer B (Server 2)! |
| **Redis Pub/Sub fan-out** | Every server publishes saved messages to Redis channel `contract:{id}`; every server subscribes and forwards to its local WebSocket clients. | Fast, lightweight, easy on managed Redis (Upstash/Render); scales to dozens of nodes. | At-most-once delivery (offline/reconnecting clients miss messages unless they sync from DB via REST on reconnect). |
| **External STOMP broker relay (RabbitMQ / ActiveMQ)** | Replace `enableSimpleBroker` with `enableStompBrokerRelay(...)`. Spring delegates `/topic` routing and heartbeats to RabbitMQ. | Native Spring STOMP integration; durable queues & routing guarantees. | Extra stateful service to operate, monitor, and back up. |

**Two subtle details seniors always check:**
- **Reconnect catch-up:** WebSockets are a *delivery optimization*, not the source of truth. Always fetch missed messages from PostgreSQL (`GET /api/contracts/{id}/messages?afterId=...`) on reconnect.
- **Revoked/expired tokens:** `WebSocketAuthChannelInterceptor` checks the JWT only on `CONNECT`. For long-lived sessions, either close sockets on token expiry or check revocation/active status periodically (or on sensitive `SEND`).
- **Backpressure & fan-out:** A single malicious client opening 10,000 connections or sending huge payloads can OOM a node — add per-user connection limits and payload size caps.

---

## Topic 5 — Search & Matching with 1 Lakh (100,000) Jobs

> **Your turn:** You have 100,000 jobs and 20,000 freelancers. A user searches `"java spring"` with `minBudget=10000` and sorts by `createdAt DESC`, and a client opens `/recommended-freelancers`. What happens to PostgreSQL and JVM memory?

**Where in your code:**
- `JobRepository.searchJobsFiltered()` uses `LOWER(j.title) LIKE LOWER(CONCAT('%', :keyword, '%'))` with `Page<Job>`.
- `JobService.recommendFreelancers()` calls `userRepository.findByRole(Role.FREELANCER)` (loads **all** freelancers) and then `contractRepository.findByFreelancer(f)` **inside a loop** (N+1 queries!), then sorts in Java!

**What breaks:**
1. **Sequential scan on search:** Leading wildcard `%java%` prevents a normal B-tree index from working. Every search scans all 100,000 rows, plus `Page<Job>` runs a **second** `SELECT COUNT(*)` full scan!
2. **N+1 + OOM on matching:** 20,000 freelancers = **20,001 SQL queries** for a single HTTP request! Request times out and kills the DB.
3. **Deep offset pagination:** `OFFSET 50000 LIMIT 10` still reads and discards 50,010 rows.

**Solutions compared:**

| Solution | How it works | Pros | Cons / Side effects |
|---|---|---|---|
| **PostgreSQL Full-Text Search (`tsvector` + GIN index) + composite index** | Add generated `search_tsv` column (weighted `title` + `description` + `skills_required`) with a `GIN` index; add partial index `(budget, created_at DESC) WHERE status = 'OPEN'`. | Orders of magnitude faster than `LIKE '%...'` at 100k–1M+ rows; **zero new infrastructure**; always consistent with DB. | Less fuzzy than dedicated search engines (no typo tolerance unless combined with `pg_trgm`); English/stemming tuning needed. |
| **PostgreSQL `pg_trgm` GIN index** | Trigram index accelerates `ILIKE '%keyword%'` and similarity queries. | Handles partial substrings & typos out of the box. | Larger index size & slightly slower writes than plain `tsvector`. |
| **Keyset / cursor pagination** | `WHERE (created_at, id) < (:lastCreatedAt, :lastId) ORDER BY created_at DESC, id DESC LIMIT 10`. | Constant `O(log n)` time even at page 5,000; avoids skipped/duplicated rows when new jobs arrive. | No random "jump to page 47" button (great for infinite scroll / Load More). |
| **Elasticsearch / OpenSearch / Typesense** | Sync jobs asynchronously (outbox/CDC) into a search index. | Faceted counts, typo tolerance, synonym ranking, geo/vector search at millions of docs. | Expensive operational overhead + dual-write sync lag + schema migrations in two places. Don't add until PostgreSQL FTS demonstrably fails. |

**Fixing `recommendFreelancers` without any new infra:**
Replace the Java N+1 loop with **one SQL aggregation query** (or precomputed `freelancer_stats` table updated on contract completion/review) that computes `completed_count`, `avg_rating`, and filters candidates using a GIN index on freelancer skills — returning top 10 directly from PostgreSQL (`LIMIT 10`).

---

## Topic 6 — File Uploads & Storage

> **Your turn:** A user uploads a profile picture (or later, a 50 MB milestone deliverable) on your Render Docker backend. Two days later Render redeploys, and someone uploads a renamed `.html` or `.exe` file pretending to be `image/png`. What happens?

**Where in your code:**
- `ProfileController.uploadProfilePicture()` writes bytes to `${app.file.upload-dir}/profiles` (externalized in `T-103`), checks `file.getSize() <= 2 MB`, validates PNG/JPEG/WebP **magic bytes**, and writes random UUID filenames. `UploadResourceConfig` + `GET /uploads/**` (`T-302`) serve local files. **Still ephemeral on Render!**

**What breaks:**
1. **Ephemeral disk:** Container restarts / redeploys wipe `uploads/profiles/`, breaking every user's avatar! Also multi-instance deployments only see files on the node that saved them.
2. **Spoofed MIME type (XSS / malware):** `Content-Type: image/png` is set by the client — anyone can send SVG/HTML/JS with that header.
3. **App server bottleneck:** Buffering large uploads (`file.getBytes()`) in JVM heap causes GC spikes and ties up servlet threads.

**Solutions compared:**

| Solution | How it works | Pros | Cons / Side effects |
|---|---|---|---|
| **Local disk** *(yours today)* | Write to `./uploads/` in container. | Zero cost for local dev. | **Broken in cloud/Docker** (lost on deploy, doesn't scale horizontally). |
| **Backend proxy to S3 / Cloudflare R2** | Client uploads to Spring Boot -> validates -> streams to S3/R2. | Centralized validation; works across restarts/instances. | Backend pays bandwidth & thread time for every MB uploaded. |
| **Pre-signed S3 / R2 direct upload** *(industry standard)* | Backend authenticates user, enforces size/type rules, returns a short-lived signed `PUT` URL -> browser uploads **directly** to object storage -> backend verifies object metadata + saves key. | Zero upload load on Spring Boot; cheap, durable, CDN-ready; supports large deliverables with multipart upload. | Requires CORS config on the bucket, cleanup job for abandoned uploads, and async image/virus scanning if untrusted. |

**Security checklist (never skip):**
- Check **magic bytes** (file signature), not just extension or `Content-Type` header.
- Generate random UUID filenames (prevents path traversal like `../../etc/passwd` and filename collisions).
- Never render uploaded SVGs inline without sanitization (SVGs can execute JS!).
- Serve user files from a **separate domain/bucket** with `Content-Disposition: attachment` for non-images and `X-Content-Type-Options: nosniff`.
- Re-encode profile images (e.g. WebP thumbnail) to strip EXIF GPS metadata and polyglot payloads.

---

## Topic 7 — Login Tokens: `localStorage` vs `HttpOnly` Cookies

> **Your turn:** Someone injects a malicious script (XSS) into a page — or steals a user's refresh token. What can they do today, and how do `HttpOnly` cookies change the trade-offs?

**Where in your code:**
- `freelancing-frontend/src/api/axiosConfig.js` reads `localStorage.getItem('token')` and `localStorage.getItem('refreshToken')`, sends `Authorization: Bearer ...`, and retries once on `401`.
- `AuthService.generateTokens()` issues a JWT access token + UUID refresh token (stored in `refersh_token`, deleting the user's previous token on login).
- `SecurityConfig.java` uses `STATELESS` sessions with CSRF disabled.

**Comparison:**

| Approach | How it works | Security profile | Trade-offs / Side effects |
|---|---|---|---|
| **`localStorage` + Bearer header** *(yours today)* | JS reads JWT & refresh token and sets `Authorization` header. | **Vulnerable to XSS** (any JS on the page can steal both tokens and impersonate the user forever). Immune to classic CSRF because browsers don't auto-attach headers. | Works trivially across separate domains (Vercel frontend + Render backend); easy mobile/API reuse. |
| **`HttpOnly; Secure; SameSite` Cookie** | Server sets cookies; browser attaches them automatically. JS **cannot** read them (`document.cookie` hides them). | **Protects token theft via XSS** (attacker can still *make requests* as the user while XSS runs, but can't exfiltrate the token offline). Introduces **CSRF risk**, mitigated by `SameSite=Lax/Strict` + CSRF token / Origin check. | Cross-site Vercel ↔ Render deployments require `SameSite=None; Secure` + tight CORS + CSRF protection (or serving behind one domain / reverse proxy). |
| **Hybrid (best practical SPA setup)** | Short-lived access JWT (`10–15 min`) **in memory only** (React state) + refresh token in `HttpOnly; Secure; SameSite` cookie, **rotated on every refresh**. | Minimizes blast radius of both XSS and CSRF; stolen refresh token reuse triggers full session revocation! | Requires refresh on initial page reload (`POST /api/auth/refresh-token`); slightly more auth plumbing. |

**Extra real bugs/limits in your current auth code:**
1. **Single refresh token per user:** `refreshTokenRepository.deleteByUser(user)` logs out the user's laptop the moment they log in on their phone! Store one row per device/session instead (with `family_id`, `revoked`, `user_agent`, `created_at`).
2. **No refresh token rotation:** `/refresh-token` returns the same refresh token forever until 7d expiry. Rotating it on every use lets you detect stolen-token reuse.
3. **Plaintext refresh token in DB:** Store a **SHA-256 hash** of the refresh token in DB (just like a password/API key) so a read-only DB leak cannot hijack live sessions.
4. **Access token revocation:** Shorten access token TTL (e.g. 15 min) so leaked JWTs or demoted users lose access quickly without hitting Redis on every request.
5. **Email verification & password reset:** `/forgot-password` now returns the same `200` message whether an email exists or not (`T-104`). Note that `RegistrationRequest` enforces min `8` chars while `AuthService.resetPassword()` still enforces min `6` — align both to `8`+.

---

## Topic 8 — Caching, Rate Limits & Monitoring

> **Your turn:** A bot hits `/api/auth/login` 500 times a second, or the homepage gets featured on Hacker News (10,000 hits/min to `GET /api/jobs/open`). You also see slow queries on Neon. How do you protect the app and know *before* users complain?

**Where in your code:**
- `application-prod.properties` defines `rate-limiting.*` properties — **but no filter/interceptor enforces them!**
- `application-prod.properties` exposes Actuator `health`, `info`, `metrics`, with HikariCP `maximum-pool-size=5`.
- `render.yaml` health check path updated from `/api/health` → `/actuator/health` (`T-106`), with `repo`, `branch: master`, `rootDir`, and `RAZORPAY_*` keys aligned (Phase 4).
- No caching layer yet.

### A. Caching (read-heavy vs correctness)
| Layer | Best for | Side effects / pitfalls |
|---|---|---|
| **HTTP `Cache-Control` / CDN** | Public static assets, public open-job listings (short `s-maxage=30`), avatars. | Hard to purge immediately if a job is cancelled (keep TTL short). |
| **In-memory cache (`Caffeine`)** | Hot small data (platform fee config, categories, top landing page jobs). | Each server instance has its own copy -> brief inconsistency across replicas; watch heap bounds. |
| **Shared cache (`Redis`)** | Shared rate limits, hot search queries, session/revocation flags, distributed counters. | **Never cache mutable money/escrow balances blindly**; cache stampede when a hot key expires (use lock/jittered TTL); adds a network hop & outage surface. |

*Rule:* Fix bad SQL/N+1 queries and missing indexes **before** adding a cache. Caching hides slow queries until a cache miss takes down the DB.

### B. Rate Limiting
| Strategy | How it works | Pros | Cons / Side effects |
|---|---|---|---|
| **Bucket4j / Resilience4j in-memory** | Per-IP / per-user token bucket in JVM. | Zero infra; simple; great for a single instance. | Resets on restart; with `N` instances, attacker gets `N × limit`. |
| **Redis token bucket / sliding window** | Atomic Lua script or Bucket4j-Redis across all nodes. | Consistent global limit across instances. | Redis latency/availability dependency (decide fail-open vs fail-closed per route: fail-closed on `/auth/*` & `/payments/*`, fail-open on public reads). |
| **Edge / Reverse proxy (Cloudflare / Nginx)** | Blocks abusive traffic *before* it reaches Java or Neon. | Cheapest CPU defense; handles DDoS/bots. | Less app-aware (harder to limit by `userId` or contract action). |

**Priority endpoints to rate limit:** `/api/auth/login`, `/api/auth/register`, `/api/auth/forgot-password`, `/api/payments/escrow/**`, `/api/profile/picture`, and `/api/jobs/search`.

### C. Monitoring & Observability (3 pillars)
1. **Logs (structured JSON + correlation ID):** Add a filter putting `requestId` (and `userId` when authenticated) in SLF4J MDC. Never log passwords, JWTs, webhook secrets, or raw payment payloads.
2. **Metrics (Golden Signals — Latency, Traffic, Errors, Saturation):**
   - P50 / P95 / P99 response time per endpoint.
   - `4xx` / `5xx` error rate (separate expected `403`/`400` from unexpected `500`s).
   - HikariCP active vs idle vs pending connections (critical with `maximum-pool-size=5`!).
   - Business counters: escrow holds, milestone releases, ledger reconciliation drift, failed webhooks, STOMP active sessions.
3. **Health checks & Alerts:**
   - **Liveness** (`/actuator/health/liveness`): is the JVM alive? (Don't restart pods just because Neon hiccuped!)
   - **Readiness** (`/actuator/health/readiness`): can it reach PostgreSQL? (Stop routing traffic while DB is down.)
   - Fix `render.yaml` `healthCheckPath` from `/api/health` -> `/actuator/health`.
   - Alert on symptoms (error rate spike, P95 latency, DB pool exhaustion, **any ledger mismatch > 0**) — not noisy CPU blips.

---

## Real Production Lessons Caught During Phases 0.5–4

These came straight out of auditing, testing, and running this marketplace locally — worth memorizing for senior interviews:

| # | Bug / Risk Found | Root Cause | Fix Applied | Senior Takeaway |
|---|---|---|---|---|
| 1 | **Bcrypt password hash leak risk in chat API & STOMP** | `ContractController.getMessages()` returned JPA entity `ContractMessage`, whose `sender` (`User`) had no `@JsonIgnore` on `password` and printed `password` in `toString()`. | Added `@JsonIgnore` on `User.password`, removed it from `toString()`, added `@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})` on `ContractMessage.sender`. Verified zero `password` field in live `GET /api/contracts/1/messages`. | **Never return JPA entities directly from controllers or WebSockets** — always map to response DTOs AND keep `@JsonIgnore` on sensitive fields as defense-in-depth. |
| 2 | **3-way milestone rounding drift (`3 × 33.33`)** | Per-milestone `HALF_UP` fee rounding can drift by `0.01` vs the contract-level `platformFee`. | Reconcile `remainingFee` on the final unpaid milestone inside `ContractService.recordMilestoneRelease()`. | Money split math must guarantee `SUM(parts) == total` exactly — always reconcile the remainder on the last tranche. |
| 3 | **Refund trusting a mutable cached column** | `resolveDispute(CANCELLED)` originally refunded `contract.amountInEscrow` directly. If a bug/partial release left that column stale, the platform could over-refund already-released money. | `computeLedgerRefundable()` caps refunds at `min(amountInEscrow, COMPLETED ESCROW_HOLD - MILESTONE_RELEASE - PLATFORM_FEE - REFUND)`. | Derive financial ceilings from the **append-only ledger**, not a single mutable status column. |
| 4 | **Slow external HTTP inside DB row lock** | `verifyEscrowPayment()` held `SELECT ... FOR UPDATE` while calling Razorpay's API — risking HikariCP pool exhaustion (`maximum-pool-size=5`). | `@Transactional(NOT_SUPPORTED)` + two short `TransactionTemplate` blocks around `fetchPayment()` with 5s/10s timeouts. | **Never hold a DB lock or transaction open across a network call.** |
| 5 | **Saved upload URLs returned `404`/`403`** | `ProfileController` saved files to disk and returned `/uploads/profiles/...`, but no `WebMvcConfigurer` mapped `/uploads/**` and `SecurityConfig` blocked it. | Added `UploadResourceConfig` + `GET /uploads/**` `permitAll()`, backed by magic-byte checks and random UUID filenames. | Saving a file isn't done until you test reading it back over HTTP with auth rules enabled (and move to S3/R2 before cloud deploys). |
| 6 | **ClientDashboard N+1 proposal counts** | Replacing `Math.random()` with `proposalAPI.getProposalsForJob(job.id)` per job creates `1 + N` requests on load. | Acceptable for MVP (< 10 jobs per client); documented upgrade path is returning `proposalCount` in `GET /api/jobs/my-jobs` via one `GROUP BY` SQL query. | Fixing fake UI data first is right, **and** flagging the N+1 trade-off avoids surprises at scale. |
| 7 | **Global duplicate-request `AbortController` broke React 18 StrictMode** | StrictMode double-mounts components in dev; cancelling identical in-flight `GET`s triggered false error banners on `200 OK` pages. | Removed global duplicate-request cancellation map from `axiosConfig.js`. | Never abort idempotent `GET`s blindly at the global client layer — cancel only inside the specific component/effect lifecycle (or let React Query dedupe). |
| 8 | **Container `PORT` override quirk** | `FreelancingServiceApplication.main()` sets `server.port` from `PORT` env var (default `10000`), ignoring `SERVER_PORT=8080`. | Explicitly set `PORT: 8080` in `docker-compose.yml` alongside `BACKEND_PORT` host mapping. | Verify which env var actually wins at runtime (`/actuator/health`), not just what `application.properties` says. |
| 9 | **GitHub Actions `secrets.*` in step `if:`** | GitHub silently skips/fails workflows using `secrets.*` directly inside job/step `if:` expressions (`Checks 0`). | Moved deploy hook secrets into step `env:` and checked `[ -n "$VAR" ]` in bash. | Always test CI triggers on a real PR — a silent `0 checks` is worse than a red build. |

---

## Quick Decision Cheat Sheet (When to Upgrade)

| Problem | Today (MVP / < 10k users) | Upgrade trigger | Next pragmatic step |
|---|---|---|---|
| Double-accept proposal | `findByIdForUpdate` | Any concurrency bug / extra writer | + PostgreSQL partial unique index (`WHERE status = 'ACCEPTED'`) |
| Duplicate webhooks | `idempotency_key` + `Contract` lock | Slow HTTP calls stalling DB pool | Move `fetchPayment` outside `@Transactional`; add webhook inbox table |
| Dual-write chat / email | Direct `convertAndSend`; no email | Ghost messages or missed resets | `AFTER_COMMIT` listener for WS; Transactional Outbox for email |
| Balance calculation | Full-history Java sum | > 10k ledger rows OR concurrent withdraw | SQL `SUM` + locked `wallets` row + daily reconciliation |
| WebSocket scaling | In-memory simple broker | Adding server #2 | Redis Pub/Sub fan-out + DB catch-up on reconnect |
| Search & matching | `LIKE '%...'` + N+1 loop | > 10k jobs / slow `/recommended-freelancers` | Single aggregate SQL + PostgreSQL `tsvector` GIN + keyset pagination |
| File uploads | Local disk (`uploads/`) | Any cloud deploy / redeploy | Pre-signed S3 / Cloudflare R2 + magic-byte check |
| Auth tokens | `localStorage` + single refresh row | Production security hardening | In-memory access JWT + rotated `HttpOnly` cookie + hashed multi-device rows |
| Rate limits & health | Unused properties + wrong health path | Public launch | Fix `/actuator/health`, add MDC request IDs, enforce Bucket4j/edge limits |

---

## My Progress Log
Mark each topic after you answer it in your own words:
- [x] Topic 0: Proposal acceptance race condition
- [ ] Topic 1: Duplicate payments & webhooks (idempotency)
- [ ] Topic 2: Dual writes & outbox pattern
- [ ] Topic 3: Balance calculation & ledger growth
- [ ] Topic 4: Scaling WebSocket chat
- [ ] Topic 5: Search & matching at 1 lakh jobs
- [ ] Topic 6: File uploads & storage
- [ ] Topic 7: `localStorage` vs `HttpOnly` cookies
- [ ] Topic 8: Caching, rate limits & monitoring
