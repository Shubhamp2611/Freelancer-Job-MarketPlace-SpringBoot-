# EXPLAINER — how Freelancer Job Marketplace works, file by file

Goal: after reading this you can explain any file, any request lifecycle, and any design decision in an interview. Updated after every task in `spec/TASKS.md`.

## 1. Big picture
```
Browser (React 18 + Vite)
   |-- Axios (Bearer JWT, 401 refresh retry) --> Spring Boot SecurityFilterChain
   |                                                |-- JwtFilter -> Controller -> Service -> JPA Repo -> PostgreSQL (Flyway)
   |                                                +-- GlobalExceptionHandler (@RestControllerAdvice)
   +-- STOMP / WebSocket (/ws) -----------------> WebSocketAuthChannelInterceptor -> /topic/contracts/{id}/messages
```

## 2. Request lifecycles (real files & functions)
- **Register / Login / Refresh:**
  `POST /api/auth/register` or `/login` -> `AuthController` -> `AuthService.register/login` (`PasswordEncoder` bcrypt check, blocks `Role.ADMIN` self-registration) -> `generateTokens(user)` (`JwtUtil.generateToken` + `RefreshTokenRepository.deleteByUser/save`) -> returns `AuthResponse`. On `401`, `freelancing-frontend/src/api/axiosConfig.js` calls `POST /api/auth/refresh-token` once with the raw refresh token string and retries the original request.
- **Create & Search Jobs:**
  `POST /api/jobs` -> `SecurityConfig` (`hasRole("CLIENT")`) -> `JobController.createJob` (`@Valid JobRequestDTO`, `SecurityUtil.getCurrentUserId()`) -> `JobService.createJob` -> `JobRepository.save`. Search: `GET /api/jobs/search` -> `JobController.searchJobs` -> `JobService.searchJobs` -> `JobRepository.searchJobsFiltered` (`Page<Job>`).
- **Submit & Accept Proposal (concurrency-safe):**
  `POST /api/proposals` -> `ProposalController.submitProposal` (`securityUtil.isFreelancer()`) -> `ProposalService.submitProposal` (verifies `OPEN` job, no duplicate, not own job). Accept: `PUT /api/proposals/{id}/accept` -> `ProposalService.acceptProposal` -> acquires pessimistic write lock via `JobRepository.findByIdForUpdate`, verifies ownership & `PENDING` status, marks proposal `ACCEPTED`, assigns freelancer, sets job `IN_PROGRESS`, and bulk-rejects all other `PENDING` proposals in the same `@Transactional` boundary.
- **Contract, Escrow & Milestone Payout:**
  `POST /api/contracts` -> `ContractService.createContract` (computes `platformFee = 10%` and `freelancerEarnings` with `BigDecimal`, creates custom or default milestone, falls back `deadline` to `dueDate`). Escrow: `POST /api/payments/escrow/{id}` -> `PaymentService.initiateEscrowPayment` (creates `PENDING` `ESCROW_HOLD` ledger entry + Razorpay order, returns public `keyId`). Capture: `/verify` (`NOT_SUPPORTED` — validates signature, calls `razorpayGateway.fetchPayment()` outside DB lock, then locks `Contract` for the short write) or `/webhook/razorpay` -> `PaymentService.verifyHmacSha256` -> `completeEscrowFunding` (writes `COMPLETED` `ESCROW_HOLD` entry idempotently) -> `ContractService.fundEscrow` (moves `PENDING` milestones to `IN_PROGRESS`). Release: `PUT /api/contracts/milestones/{id}/approve` -> `ContractService.approveMilestone` (locks `Contract` via `findByIdForUpdate`, delegates to `ContractService.recordMilestoneRelease`, deducts 10% `PLATFORM_FEE` reconciling final-milestone rounding drift, credits net `MILESTONE_RELEASE`, subtracts gross from `amountInEscrow`).
- **Real-time Contract Chat:**
  `POST /api/contracts/{id}/messages` -> `ContractService.sendMessage` (verifies client/freelancer membership, saves `ContractMessage`) -> `SimpMessagingTemplate.convertAndSend("/topic/contracts/{id}/messages", saved)`. Clients subscribe via `freelancing-frontend/src/api/stompClient.js` over `/ws` authenticated by `WebSocketAuthChannelInterceptor` and render inside `ContractChat.js`. `User.password` carries `@JsonIgnore` so sender hashes never serialize.
- **Dispute & Admin Resolution:**
  `PUT /api/contracts/{id}/dispute` -> `ContractService.raiseDispute` (locks `Contract`, sets `DISPUTED`). Admin: `PUT /api/admin/contracts/{id}/resolve-dispute` -> `AdminController.resolveDispute` (`ROLE_ADMIN`) -> `ContractService.resolveDispute` (locks `Contract`; on `CANCELLED`, caps `REFUND` ledger entry strictly via `computeLedgerRefundable()` so released money and platform fees are never refunded).

## 3. Per-file notes (add/update as tasks execute)

```
### path/to/file
- Purpose: one sentence
- Key parts: classes/methods/exports and what each does
- Connects to: callers and callees
- Why it is written this way: design decision / trade-off
- Check yourself: 2 interview questions you should be able to answer
```

### PROJECT_ROADMAP.md
- Purpose: High-level historical roadmap summary; points contributors to `spec/SPEC.md` and `spec/TASKS.md` as the source of truth.
- Key parts: Current stack summary, architecture overview, historical fixes, 4-phase milestones, and next-step link.
- Connects to: `spec/SPEC.md` and `spec/TASKS.md`.
- Why it is written this way: Eliminated stale MySQL/CRA/Flyway/duplicate-WebSocket notes so new readers aren't misled while keeping historical context intact.
- Check yourself: Which file wins if `PROJECT_ROADMAP.md` and `spec/SPEC.md` ever disagree?

### Freelancing_Service/.env.example & Freelancing_Service/.gitignore
- Purpose: Documents required backend environment variables using placeholders only and prevents local `.env` files and runtime `uploads/` from being committed.
- Key parts: Placeholder `DATABASE_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION_MS`, `CORS_ALLOWED_ORIGINS`; ignore rules `.env`, `.env.*`, `!.env.example`, `uploads/`.
- Connects to: `application.properties`, `application-prod.properties`, `docker-compose.yml`, and root Git hygiene.
- Why it is written this way: `Freelancing_Service/.env` was previously untracked without an ignore rule, and `.env.example` held literal Neon DB connection details. Keeping `!.env.example` lets developers copy the template safely without committing secrets.
- Check yourself: Why must you still rotate a database password after replacing it in `.env.example`?

### Freelancing_Service/src/main/java/com/marketplace/security/SecurityConfig.java
- Purpose: Configures stateless Spring Security filter chain, JWT filter order, route authorization, and CORS.
- Key parts: `securityFilterChain` (permits public `GET /api/jobs/status/**` and restricts `GET /api/proposals` & `/api/proposals/status/**` to `ROLE_ADMIN`, backed by controller-level `AccessDeniedException` checks in `ProposalController`), `authenticationManager`, `corsConfigurationSource` (reads `app.cors.allowed-origins`).
- Connects to: `JwtFilter`, all REST controllers, `WebSocketConfig` (`/ws/**` permitted at HTTP layer; STOMP auth enforced in channel interceptor).
- Why it is written this way: `STATELESS` session policy fits JWT APIs; ordering specific matchers (`/api/jobs/my-jobs`, `/api/jobs/status/**`, `GET /api/proposals`) before broad wildcards prevents accidentally exposing or over-restricting routes.
- Check yourself: Why is CSRF disabled here? Why check `ROLE_ADMIN` in both `SecurityConfig` and `ProposalController`?

### Freelancing_Service/src/main/java/com/marketplace/exception/GlobalExceptionHandler.java
- Purpose: Central `@RestControllerAdvice` turning thrown exceptions into consistent JSON error payloads (`timestamp`, `status`, `error`, `message`).
- Key parts: `handleAccessDenied` (`403`), `handleValidation` (`400`), `handleRuntimeException` (`400`), `handleException` (`500`, logs stack trace server-side via SLF4J and returns `"An unexpected error occurred"`), `buildError`.
- Connects to: All Spring MVC controllers.
- Why it is written this way: Prevents duplicating try/catch response formatting in every controller and keeps internal SQL/stack details out of `500` responses while still logging them server-side for debugging.
- Check yourself: Why should `500` responses return a generic message to clients while logging the full exception server-side?

### Freelancing_Service/src/main/java/com/marketplace/job/JobService.java
- Purpose: Handles job CRUD, filtered search, soft deletion, and explainable freelancer matching.
- Key parts: `createJob`, `updateJob`, `deleteJob`, `searchJobs`, `recommendFreelancers`, `scoreFreelancer`, `convertToDTO`.
- Connects to: `JobController`, `JobRepository`, `UserRepository`, `ContractRepository`.
- Why it is written this way: Soft-cancelling (`CANCELLED`) preserves contract/proposal foreign keys; `scoreFreelancer` uses transparent additive weights (base, email verification, completed contracts, avg rating, keyword matches) capped at 100.
- Check yourself: Why can't a job be updated or cancelled once it leaves `OPEN` status?

### Freelancing_Service/src/main/java/com/marketplace/proposal/ProposalService.java
- Purpose: Implements proposal submission, access-checked reads, withdrawal, rejection, and race-safe acceptance.
- Key parts: `submitProposal`, `acceptProposal` (`findByIdForUpdate`), `rejectProposal`, `withdrawProposal`, `acceptProposalAndCreateContract`.
- Connects to: `ProposalController`, `ProposalRepository`, `JobRepository`, `ContractService`.
- Why it is written this way: Locking the parent `Job` row inside `@Transactional` prevents two concurrent `accept` requests from both succeeding for the same job.
- Check yourself: What race condition would occur if `acceptProposal` used `jobRepository.findById` instead of `findByIdForUpdate`?

### Freelancing_Service/src/main/java/com/marketplace/contract/ContractService.java
- Purpose: Manages contracts, milestones, escrow state, reviews, messages, and dispute workflows.
- Key parts: `createContract`, `fundEscrow`, `submitMilestone`, `approveMilestone` (locks `Contract` via `findByIdForUpdate`, guards `ACTIVE`, deducts 10% `PLATFORM_FEE` reconciling any `0.01` rounding drift on the final unpaid milestone, credits net `MILESTONE_RELEASE`, subtracts gross from `amountInEscrow`), `requestRevision`, `completeContract`, `submitReview`, `sendMessage`, `raiseDispute` (locks `Contract`), `resolveDispute` (locks `Contract`, caps `CANCELLED` refunds via `computeLedgerRefundable`).
- Connects to: `ContractController`, `AdminController`, `PaymentService`, `MilestoneRepository.findContractIdById`, `LedgerEntryRepository`, `SimpMessagingTemplate`.
- Why it is written this way: Uses `BigDecimal` (`RoundingMode.HALF_UP`) to avoid floating-point rounding bugs and checks `ESCROW_HOLD` ledger existence before funding escrow. Fetching the `contractId` scalar before locking `Contract` ensures `Milestone` is read fresh from DB under lock; reconciling `remainingFee` on the final unpaid milestone eliminates split-total drift. In `resolveDispute(CANCELLED)`, refunding `min(amountInEscrow, COMPLETED ESCROW_HOLD - MILESTONE_RELEASE - PLATFORM_FEE - REFUND)` guarantees released money and platform fees are never refunded even if `amountInEscrow` is stale.
- Check yourself: Why fetch `contractId` as a scalar query instead of calling `milestoneRepository.findById` before `findByIdForUpdate`? Why recompute refundable escrow from `ledger_entries` instead of trusting `contract.amountInEscrow` alone?

### Freelancing_Service/src/main/java/com/marketplace/payment/PaymentService.java
- Purpose: Coordinates Razorpay escrow orders, HMAC-SHA256 verification/webhooks, ledger entries, and race-safe freelancer withdrawals.
- Key parts: `initiateEscrowPayment` (also returns public `keyId` for Checkout), `verifyEscrowPayment` (`NOT_SUPPORTED` — validates ownership/HMAC in a short read, calls `razorpayGateway.fetchPayment()` **outside** any DB lock/connection, then locks `Contract` only for the short ledger write), `handleRazorpayWebhook`, `completeEscrowFunding`, `recordMilestoneRelease` (delegates to `ContractService.recordMilestoneRelease`), `withdraw` (locks user row via `UserRepository.findByIdForUpdate`), `verifyHmacSha256`, `toPaise`.
- Connects to: `PaymentController`, `RazorpayGateway`, `UserRepository`, `LedgerEntryRepository`, `ContractRepository`, `ContractService`.
- Why it is written this way: `MessageDigest.isEqual` prevents timing attacks on HMAC comparisons; unique `idempotency_key` + `findByIdForUpdate` makes concurrent `/verify` and webhook deliveries execute once; locking the `User` row in `withdraw` prevents two concurrent withdrawals with different `Idempotency-Key`s from double-spending.
- Check yourself: What happens if Razorpay sends the exact same `payment.captured` webhook twice? What race condition did locking the `User` row in `withdraw()` fix?

### Freelancing_Service/src/main/java/com/marketplace/user/ProfileController.java
- Purpose: Exposes authenticated profile retrieval/update, validated picture uploads, and client/freelancer directory endpoints.
- Key parts: `getMe`, `updateProfile`, `uploadProfilePicture` (reads `app.file.upload-dir`, validates PNG/JPEG/WebP magic bytes via `detectImageExtension`), `getFreelancers`, `getClients`.
- Connects to: `SecurityUtil`, `UserRepository`, `UserProfileDTO`, `application-prod.properties` (`app.file.upload-dir`).
- Why it is written this way: Returns `UserProfileDTO` so password hashes are never serialized; checking file header magic bytes stops spoofed `Content-Type` uploads (e.g. HTML/JS disguised as `image/png`).
- Check yourself: Why is checking only `file.getContentType()` insufficient for upload security? What still needs upgrading for cloud deploys?

### freelancing-frontend/src/components/contracts/MilestoneTracker.js
- Purpose: Renders ordered contract milestones with role-gated submit, approve, and revision actions inside `ContractDetails.js`.
- Key parts: React Query v5 `useQuery({ queryKey, queryFn, enabled })` and `useMutation({ mutationFn, onSuccess, onError })`, per-row `inputs` map, inline error/success `<Alert>`s, empty state, null-safe due date, `₹` display.
- Connects to: `ContractDetails.js`, `contractAPI.js` (`getMilestones`, `submitMilestone`, `approveMilestone`, `requestRevision`).
- Why it is written this way: Upgraded from removed React Query v4 positional args (which crashed under `@tanstack/react-query` `^5.8.4`) and replaced shared feedback + `window.prompt()`/`alert()` with safe per-row inline controls.
- Check yourself: Why did `useQuery(['milestones', contractId], fn)` break in TanStack React Query v5?

### freelancing-frontend/src/utils/razorpayCheckout.js
- Purpose: Shared client helper that creates a server-side Razorpay order, opens Checkout, and resolves **only** after `POST /api/payments/escrow/{id}/verify` confirms `escrowFunded === true`.
- Key parts: `payEscrowWithRazorpay(contractId, description)` — calls `paymentAPI.createEscrowPayment`, checks `keyId` (from server or `VITE_RAZORPAY_KEY_ID`) + `orderId` + `window.Razorpay`, handles `handler`, `modal.ondismiss`, and `payment.failed` with a `settled` guard.
- Connects to: `FundEscrow.js`, `EscrowPayment.js`, `ContractDetails.js`, `paymentAPI.js`, `index.html` (Razorpay script), `PaymentController`.
- Why it is written this way: Eliminated three duplicate fake "Escrow funded" flows and guarantees UI never shows success before server-side HMAC + Razorpay API confirmation.
- Check yourself: Why must `/verify` run on the backend instead of trusting `handler(response)` in the browser alone?

### freelancing-frontend/src/api/axiosConfig.js
- Purpose: Shared Axios client with base URL, Bearer token injection, and single `401` refresh-token retry.
- Key parts: request interceptor (`Authorization` header), response interceptor (refresh retry on `401`, logout redirect on failure). Removed the global duplicate-request `AbortController` map because it cancelled legitimate React 18 StrictMode double-mounts and triggered false error banners on `200 OK` pages.
- Connects to: All `src/api/*API.js` modules, `AuthController` (`/api/auth/refresh-token`), `authSlice.js` (now stores/clears `refreshToken` on login/register/logout).
- Why it is written this way: Centralizes auth headers and token refresh so individual pages don't duplicate retry/logout logic.
- Check yourself: Why does the interceptor check `!originalRequest._retry && !originalRequest.url?.includes('/auth/')`? Why did unconditional duplicate-request cancellation break React StrictMode?

### Freelancing_Service/src/main/java/com/marketplace/config/UploadResourceConfig.java
- Purpose: Serves uploaded profile images under `/uploads/**` from the configured `app.file.upload-dir` directory.
- Key parts: `addResourceHandlers` resolves `app.file.upload-dir` to a normalized `file:///` URI with trailing slash.
- Connects to: `ProfileController.uploadProfilePicture` (writes `/uploads/profiles/<uuid>.<ext>`), `SecurityConfig` (permits `GET /uploads/**`), `ProfilePage.js`.
- Why it is written this way: Without a resource handler and permit rule, saved avatar URLs returned `404`/`403` when rendered in `<Avatar src=... />`. *(Local disk remains ephemeral on Render; use object storage for production.)*
- Check yourself: Why normalize the path and keep random UUID filenames when serving static uploads?

### Freelancing_Service/src/main/java/com/marketplace/user/User.java & ContractMessage.java
- Purpose: `User` models marketplace accounts; `ContractMessage` models contract chat messages.
- Key parts: Added `@JsonIgnore` on `User.password` and removed `password` from `User.toString()`; added `@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})` on `ContractMessage.sender`.
- Connects to: `ContractController.getMessages`, `ContractService.sendMessage` (STOMP broadcast), `ContractChat.js`.
- Why it is written this way: Prevents bcrypt password hashes from leaking inside chat REST/WebSocket payloads or logs, and avoids Jackson failures on Hibernate lazy proxies.
- Check yourself: Why didn't `ProfileController` leak `password` while `ContractController.getMessages` could?

### freelancing-frontend/src/components/contracts/ContractChat.js
- Purpose: Live contract messaging UI mounted inside `ContractDetails.js`.
- Key parts: Fetches history via `contractAPI.getMessages`, subscribes to `/topic/contracts/{id}/messages` via `stompClient.js` with `id`-based deduplication, sends via `contractAPI.sendMessage`.
- Connects to: `ContractDetails.js`, `contractAPI.js`, `stompClient.js`, `ContractController`.
- Why it is written this way: Combines REST persistence with STOMP push updates and dedupes by `id` so messages don't appear twice on reconnect/refresh.
- Check yourself: Why is `unsubscribe()` returned inside `useEffect` cleanup?

### freelancing-frontend/src/pages/WalletPage.js & AdminDashboard.js & ResetPassword.js
- Purpose: Wires ledger history + idempotent freelancer withdrawals (`/wallet`), live admin metrics + dispute resolution (`/admin`), and token-based password reset (`/reset-password`).
- Key parts: `WalletPage` (`paymentAPI.getHistory`, `paymentAPI.withdraw` with `Idempotency-Key`); `AdminDashboard` (`adminAPI.getDashboardStats`, `getFinancialReport`, `getUsers`, `resolveDispute`, `jobAPI.getAllJobs`); `ResetPassword` (`?token=` query param, `authAPI.resetPassword`, 8-char check).
- Connects to: `App.js`, `ProfilePage.js`, `ForgotPassword.js`, `PaymentController`, `AdminController`, `AuthController`.
- Why it is written this way: Replaces mocked `AdminDashboard` data and exposes real backend workflows without adding extra dependencies.
- Check yourself: Why does `WalletPage` send an `Idempotency-Key` header on withdrawal requests?

### freelancing-frontend/src/pages/ClientDashboard.js & FreelancerDashboard.js
- Purpose: Role dashboards showing real job, proposal, contract, and earnings metrics in `₹`.
- Key parts: `ClientDashboard` aggregates real `jobAPI.getJobs('my-jobs')`, `proposalAPI.getProposalsForJob`, and `contractAPI.getMyContracts` (removed `Math.random()` and hardcoded `45800`); `FreelancerDashboard` derives `totalEarnings`, average `clientRating`, `completionRate`, and `profileCompletion` from real contract/user data (removed `12450`, `4.8`, `95%`, `2h`, `Top 10%`, `100%`, fake trend pills).
- Connects to: `jobAPI.js`, `proposalAPI.js`, `contractAPI.js`.
- Why it is written this way: Ensures dashboards never show fabricated numbers that contradict ledger/database reality.
- Check yourself: What is the trade-off of calling `proposalAPI.getProposalsForJob(job.id)` per job on `ClientDashboard` as job count grows?

### freelancing-frontend/src/App.js
- Purpose: Top-level provider composition (Redux, Theme, Notification, React Query) and React Router route definitions with role guards.
- Key parts: `RootLayout`, `router` (`createBrowserRouter`), `ProtectedRoute` wrappers for `ADMIN`/`CLIENT`/`FREELANCER`.
- Connects to: `src/pages/*`, `src/components/*`, `src/store/store.js`.
- Why it is written this way: Groups layout shell via `<Outlet />` and enforces client-side role navigation alongside backend RBAC.
- Check yourself: Why is `ProtectedRoute` a UX convenience and not a security boundary?

## 4. Decisions log
- **SDD baseline at repo root (`C:\Freelancer-Job-MarketPlace-SpringBoot-`):** Both `Freelancing_Service/` and `freelancing-frontend/` plus `.github/workflows/ci.yml` live here, so `AGENTS.md`, `spec/`, and `docs/` cover the whole monorepo from one place.
- **`spec/SPEC.md` reflects actual code first:** Existing PostgreSQL/Flyway/WebSocket/Razorpay implementation is documented as-is; discovered security/config issues are queued in `spec/TASKS.md` rather than silently assumed fixed.
- **`PLATFORM_FEE` added to `SPEC.md` ahead of `T-004`:** Documents the target ledger entry type for milestone fee deduction so implementation in Phase 0.5 matches the spec.
- **Consolidated to one monorepo:** `Freelancer-Job-MarketPlace-SpringBoot-` tracks both `Freelancing_Service/` and `freelancing-frontend/` (106 regular files). The leftover nested `freelancing-frontend/.git/` folder (old `2026-02-17` snapshot, no missing files on `upgrade`) was moved outside the project as a backup so all PRs, Issues, and CI run in one repo.
- **`T-105` ledger deduplication without circular beans:** Because `PaymentService` already depends on `ContractService`, `ContractService.recordMilestoneRelease()` holds the single milestone-release + `PLATFORM_FEE` write path and `PaymentService.recordMilestoneRelease()` delegates to it.
- **`T-106` non-blocking Razorpay verification:** `verifyEscrowPayment()` runs with `TxType.NOT_SUPPORTED` and two short `TransactionTemplate` blocks so slow external HTTP calls never hold a PostgreSQL lock or HikariCP connection.
- **`T-203` frontend testing decision:** Keep `npm run build` + live Chrome E2E verification instead of adding new Vitest/RTL dependencies (per `AGENTS.md` minimal-dependency rule; revisit if frontend logic grows).
- **Phase 4 release prep (`T-401`–`T-404`):** Added root `README.md`, aligned `spec/SPEC.md` and `docs/TESTING.md` with actual verified results, removed stale `upgrade` branch from `.github/workflows/ci.yml`, and updated `Freelancing_Service/render.yaml` (`repo`, `branch: master`, `rootDir`, `RAZORPAY_*` keys).
- **V2.0 bug fixes & polish (`T-501`–`T-503`):** Fixed `Contract.setFreelancerRating()` validating `clientRating` instead of `freelancerRating`, aligned `AuthService.resetPassword()` min length to `8` (matching `RegistrationRequest`), added standalone unit test `V2BugFixTest`, replaced remaining `$` → `₹` on `JobsPage`/`JobDetails`/`FreelancerDashboard`/`ProfilePage`, hid `Create Contract` behind `View Contract` once a contract exists, and removed hardcoded `'24'`, `'3'`, and `messagesCount = 3` from `Header.js`.
- **V2.1 per-milestone escrow & cancellation (`T-504`–`T-508`):** Added Flyway `V5__milestone_escrow_and_constraints.sql` (`milestones.escrow_funded`/`escrow_funded_at`/`cancelled_at` + Postgres partial unique index `uq_one_accepted_per_job`), removed hidden `amountInEscrow` overwrites from `Contract.setEscrowFunded()` and `setAmountPaidToFreelancer()`, added `/api/payments/escrow/milestones/{milestoneId}` + `/verify` (`TxType.NOT_SUPPORTED`) + webhook branching on `pendingOrder.getMilestone()`, added `POST /api/contracts/milestones/{milestoneId}/cancel` with ledger-capped per-milestone refund (`computeMilestoneLedgerRefundable`), updated `completeContract()` & `isFinalUnpaidMilestone` to ignore `CANCELLED` milestones, reused `openRazorpayCheckout()` in `razorpayCheckout.js`, and wired `Fund Milestone` / `Cancel` in `MilestoneTracker.js`.
- **V2.2 production hardening (`T-509`, `T-510`, `T-512`):** SHA-256 hashed refresh tokens with multi-device sessions & rotation on `/refresh-token` (plus `axiosConfig.js` persisting rotated `refreshToken`), Flyway `V6__outbox_events.sql` + `@Scheduled OutboxPublisher` (logs queued events until an SMTP/Resend dependency is approved), `@TransactionalEventListener(AFTER_COMMIT)` `ContractMessageBroadcaster` preventing ghost chat messages, `RequestIdFilter` (`X-Request-Id` / SLF4J MDC), and `RateLimitFilter` (`429` JSON on auth endpoints when `rate-limiting.enabled=true`). *(Deferred `T-511` S3/R2 uploads until bucket & SDK dependency are chosen.)*
- **Stitch Dark SaaS UI (`feat/shubham/ui-stitch-dark-saas`):** Created Stitch project `projects/15304454368876515941` with reusable `SkillBridge` design system (`assets/2a47cf235b33468d8dc101e8306bf229`) and generated desktop screens for `ClientDashboard` + `FreelancerDashboard`. Wired `ThemeContext.js` to `getTheme()` from `src/theme.js` (default `'dark'`), redesigned `ClientDashboard.js` to match `#0A0A0F`/`#111118`/`#16161F`/`#6EE7B7`/`#818CF8`, and fixed dark contrast in `ContractDetails.js` and `ContractChat.js`.
- **Kaamly Dual Theme (`feat/shubham/kaamly-aurora-obsidian-ui`):** Rebranded UI to **`Kaamly`** (`index.html`, `Header`, `Footer`, `Login`, `Register`, `ForgotPassword`, `HelpPage`, `razorpayCheckout`). Implemented CSS variable design system (`[data-theme="light"]` = Concept B **Luminous Aurora Glass** `#F4F5FA`/`#6366F1`→`#EC4899`/`#0D9488`; `[data-theme="dark"]` = Concept F **Obsidian Velvet & Champagne Gold** `#100E17`/`#181524`/`#F5B041`/`#14B8A6`) wired via `ThemeContext.js` + `theme.js`, replacing hardcoded `DARK = { ... }` hex blocks across all 10+ pages and keeping 100% real API data.
- **Gravitas security audit fixes (`fix/shubham/gravitas-security-findings`):** Clamped `JobController.searchJobs` `size` (`1..50`) and allowlisted `sortBy`, enforced owner-only check on `recommendFreelancers()`, ignored spoofable `X-Forwarded-For` unless `rate-limiting.trust-proxy=true` + evicted expired windows at `10_000` keys in `RateLimitFilter`, unified `login()` error message (`"Invalid email or password"`), rejected `amount.scale() > 2` in `PaymentService.withdraw()`, caught `UsernameNotFoundException` in `JwtFilter`, and replaced `AdminController` `findAll()`/`.size()` table scans with SQL `COUNT`/`SUM` (`ContractRepository.sumTotalContractValue`/`countByEscrowFundedTrue`). Covered by `SecurityAuditFixesTest`.
- *(Append new architectural decisions here after each task.)*

## 5. Self-test interview questions
1. How do you prevent double-booking a job when two clients/requests accept different proposals simultaneously?
2. How does the payment escrow flow stay safe against spoofed webhooks or duplicate webhook delivery?
3. Why is the ledger table append-only with `idempotency_key` instead of just storing a single mutable `balance` column?
4. What is the difference between `localStorage` JWT storage and `HttpOnly` cookies, and what trade-off does this app make?
5. How do Flyway migrations (`V1`–`V4`) interact with Hibernate `ddl-auto=validate` in production and Testcontainers tests?
