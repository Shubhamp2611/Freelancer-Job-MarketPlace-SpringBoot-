# TASKS — execute in order

Legend: execute one task at a time following `AGENTS.md`. Check `[x]` only after its `"Done when:"` check passes.
`REVIEW GATE` = stop, summarize, wait for human approval.
After EVERY task: update `docs/EXPLAINER.md`, run the relevant check, and commit.

## Phase 0 — Baseline & Immediate Risk Fixes
- [x] **T-001 Scaffold & existing baseline.** Monorepo already contains `Freelancing_Service/` (Spring Boot `3.5.16`, Flyway `V1`–`V4`, Docker), `freelancing-frontend/` (React `18` + Vite `6`), `docker-compose.yml`, and `.github/workflows/ci.yml`.
  Done when: existing structure is audited and captured in `spec/SPEC.md`.
- [x] **T-002 Sanitize `.env.example` & verify git hygiene.** Replace real-looking Neon DB URL/username/password in `Freelancing_Service/.env.example` with safe placeholder values and document credential rotation for the user.
  Done when: `Freelancing_Service/.env.example` has placeholders only and no secrets appear in tracked config files.
- [x] **T-003 Align `PROJECT_ROADMAP.md` (or mark superseded).** Update stale MySQL/Flyway/duplicate WebSocket notes in `PROJECT_ROADMAP.md` to match PostgreSQL + `spec/SPEC.md`.
  Done when: roadmap references PostgreSQL and accurately reflects Flyway `V1`–`V4` and WebSocket status.

## Phase 0.5: Money fixes (before Phase 1)
- [x] **T-004 Deduct the platform fee on each milestone release.**
  Done when: a test shows a freelancer can't withdraw more than their earnings, and a `PLATFORM_FEE` entry is recorded.
- [x] **T-005 Check admin refunds after a partial release.**
  Done when: a test shows released money is never refunded.
- [x] **T-006 Wire Razorpay test Checkout and `/verify` into the UI.**
  Done when: success shows only after the server confirms funding.

**REVIEW GATE 0: human makes a test-mode payment in the browser.**

## Phase 1 — Backend Hardening
- [x] **T-101 Tighten `GlobalExceptionHandler`.** Return a generic message on `500` (log exception server-side), avoid exposing internal messages, and preserve `403`/`400` structured JSON shape. Optionally introduce domain exceptions for `404`/`409` if keeping the diff small.
  Done when: unhandled `Exception` returns `500` without leaking internal exception messages.
- [x] **T-102 Lock down `ProposalController` admin routes.** Restrict `GET /api/proposals` and `GET /api/proposals/status/{status}` to `ROLE_ADMIN` (in both `SecurityConfig` and/or controller guard), and verify `GET /api/jobs/status/{status}` access rule matches `SPEC.md`.
  Done when: non-admin calls to `GET /api/proposals` return `403 Forbidden`, while `ADMIN` succeeds.
- [x] **T-103 Externalize CORS & upload path config.** Wire `SecurityConfig.corsConfigurationSource()` (and `WebSocketConfig` origins) to `app.cors.allowed-origins` with localhost default for dev; wire `ProfileController.uploadProfilePicture()` to `app.file.upload-dir`, validate file magic bytes (PNG/JPEG/WebP), and use safe filenames.
  Done when: CORS origins and upload directory come from configuration and spoofed content types are rejected.
- [x] **T-104 Auth hardening.** Check `AuthService.register()` default role behavior (`USER` vs requiring `CLIENT | FREELANCER`), prevent `forgotPassword` from enumerating missing accounts (`"sent if account exists"` should not throw 400 when email is absent), and consider documenting/wiring mail delivery if desired.
  Done when: unknown email on `/forgot-password` returns the same `200` generic message as a known email.
- [x] **T-105 Deduplicate milestone ledger write.** Route `ContractService.approveMilestone()` through `PaymentService.recordMilestoneRelease()` (or a shared ledger helper to avoid circular beans) so ledger recording lives in one place.
  Done when: milestone approval still writes one idempotent `MILESTONE_RELEASE` entry (plus `PLATFORM_FEE`) with zero circular dependency errors.
- [x] **T-106 Payment lock, password validation & config alignment.** Move `razorpayGateway.fetchPayment()` outside the `Contract` row lock in `PaymentService.verifyEscrowPayment()` (and add `RestClient` HTTP timeouts), add `@Size(min = 8)` to `RegistrationRequest.password`, fall back `deadline` to `dueDate` in `ContractService.createContract()`, and fix `render.yaml` `healthCheckPath` from `/api/health` to `/actuator/health`.
  Done when: tests cover short password rejection (`400`), `dueDate`-only contract creation populating `deadline`, and `verifyEscrowPayment` passes `RazorpayEscrowSecurityTest`.

**REVIEW GATE 1 — backend hardening.** Human reviews diffs, runs API checks, reads updated `docs/EXPLAINER.md`.

## Phase 2 — Automated Tests
- [x] **T-201 Run & verify existing backend suite.** Run `./mvnw test` in `Freelancing_Service/` and record actual pass/fail output (note whether Docker is required for `PostgresIntegrationTest`).
  Done when: exact test results are recorded honestly with any failures logged.
- [x] **T-202 Add regression tests for Phase 1 fixes.** Cover non-admin `403` on `GET /api/proposals`, `500` error masking, `/forgot-password` non-enumeration, and spoofed image upload rejection.
  Done when: new tests pass under `./mvnw test`.
- [x] **T-203 Add frontend smoke test check (optional — ask before adding test deps).** Confirm with human whether to add Vitest + React Testing Library or keep `npm run build` + manual QA as the frontend gate.
  Done when: decision recorded in `docs/EXPLAINER.md` and `npm run build` passes.

**REVIEW GATE 2 — tests green.**

## Phase 3 — Frontend Alignment & Polish
- [x] **T-301 Verify API contract alignment & fix known UI blockers.** Fix `MilestoneTracker.js` React Query v5 syntax, `authAPI.refreshToken` `Content-Type: text/plain`, `authAPI.logout` clearing `refreshToken`, remaining `ContractDetails.js` DTO field names (`description`, `clientName`/`freelancerName`), `testConnection.js` (`/actuator/health`), `$` vs `₹` currency consistency, and blocking `alert()` calls.
  Done when: zero mismatched endpoint paths, React Query crashes, or broken error reads remain in `src/`.
- [x] **T-302 Wire missing real UI features & end-to-end flow check.** Wire `stompClient.js` live contract chat into `ContractDetails.js`, replace mocked data in `AdminDashboard.js` with `adminAPI`, wire dispute raise/resolve + profile picture upload + `/reset-password`, remove hardcoded mock dashboard stats, and verify the full flow in the browser.
  Done when: all flows work cleanly in the browser against the local backend with zero console errors. *(Verified live for `CLIENT`, `FREELANCER`, and `ADMIN` against rebuilt Docker backend.)*

**REVIEW GATE 3 — end-to-end demo in the browser.** *(Verified live across all 3 roles.)*

## Phase 4 — Final Quality & Release Prep
- [x] **T-401 Complete `docs/TESTING.md`.** Verify every row matches `spec/SPEC.md` Section 10; human fills actual test results.
- [x] **T-402 Finalize `docs/EXPLAINER.md`.** Ensure all modified files, request lifecycles, decisions, and interview Q&As reflect the final code.
- [x] **T-403 Update/verify root `README.md` & fresh-clone check.** Document architecture, setup, env vars (placeholders only), how to run backend/frontend/Docker/tests, and known limitations from `SPEC.md` Section 11. Test a fresh setup cleanly.
- [ ] **T-404 CI/CD & deployment check.** Confirm `.github/workflows/ci.yml` passes, Docker healthcheck stays green, and Render/Vercel environment variables are configured (including rotated Neon DB credentials). *(Config updated in `ci.yml` & `render.yaml`; Neon/Render rotation + Vercel monorepo source switch remain human actions.)*

**FINAL GATE — human reviews, confirms manual QA in `docs/TESTING.md`, and ships.**

---

## V2.0 — Bug Fixes & UI Polish
- [x] **T-501 Fix `Contract.setFreelancerRating()` & password reset min length.** Validate `freelancerRating` instead of `clientRating` in `Contract.java`; enforce min `8` chars in `AuthService.resetPassword()` to match `RegistrationRequest`.
  Done when: invalid ratings and `< 8` char resets are rejected cleanly.
- [x] **T-502 Add unit tests for `T-501`.** Test `setFreelancerRating(0|6)` throws `IllegalArgumentException`, valid `1–5` succeeds, and `AuthService.resetPassword()` rejects `< 8` chars.
  Done when: new unit tests pass under `./mvnw.cmd test`.
- [x] **T-503 Frontend INR & polish fixes.** Replace remaining `$` → `₹` in `JobsPage.js`, `JobDetails.js`, `FreelancerDashboard.js` (`Active Proposals`), `ProfilePage.js` (`Profile Statistics`); remove hardcoded `'24'`, `'3'`, and `messagesCount = 3` from `Header.js`.
  Done when: `npm run build` exits `0` and core views show `₹` with zero fake nav badges.

**REVIEW GATE V2.0 — review PR, merge before starting `V5` migration.**

## V2.1 — Per-Milestone Escrow & Cancellation (`mode=migration` checkpoint)
- [x] **T-504 Flyway `V5__milestone_escrow_and_constraints.sql`.** Add `escrow_funded`, `escrow_funded_at`, `cancelled_at` to `milestones` and partial unique index `uq_one_accepted_per_job` on `proposals(job_id) WHERE status = 'ACCEPTED'`.
- [x] **T-505 Remove hidden side-effects in `Contract.java`.** Make `setEscrowFunded` and `setAmountPaidToFreelancer` pure setters; update balances explicitly under `findByIdForUpdate` in `ContractService`.
- [x] **T-506 Per-milestone Razorpay funding & `/verify` endpoints.** Add `/api/payments/escrow/milestones/{milestoneId}` and `/verify` (`TxType.NOT_SUPPORTED`); distinguish milestone vs contract orders in webhook handler.
- [x] **T-507 Per-milestone submit guard & cancellation.** Guard `submitMilestone` by `milestone.escrowFunded || contract.escrowFunded`; add `POST /api/contracts/milestones/{milestoneId}/cancel` with ledger-capped refund.
- [x] **T-508 Wire per-milestone UI.** Extend `razorpayCheckout.js` and `MilestoneTracker.js` with `Fund Milestone` and `Cancel` flows; cover with integration tests (partial fund, partial cancel, duplicate webhook, concurrent accept).

**REVIEW GATE V2.1 — human executes a live Razorpay Test Mode single-milestone payment & cancellation.**

## V2.2 — Production Hardening
- [x] **T-509 Auth hardening.** SHA-256 hash refresh tokens, support multi-device sessions + rotation (optional `HttpOnly` cookie deferred).
- [x] **T-510 Transactional Outbox & `AFTER_COMMIT` chat.** Add `outbox_events` (`V6`) + `@Scheduled` `OutboxPublisher` (mail sender dependency deferred until approved); move STOMP `convertAndSend` to `@TransactionalEventListener(AFTER_COMMIT)`.
- [ ] **T-511 Object storage.** Swap local disk `uploads/` to pre-signed S3 / Cloudflare R2. *(Deferred: requires cloud bucket choice & SDK dependency approval.)*
- [x] **T-512 Rate limiting & MDC logging.** Enforce `rate-limiting.*` properties on auth POST endpoints (`RateLimitFilter`, `429` JSON; no Bucket4j dependency added) + add MDC `requestId` filter (`RequestIdFilter`).

## V2.3 — Scale & Remaining Real UI
- [ ] **T-513 Search & matching at scale.** Postgres `tsvector` + GIN index for job search; single SQL aggregate query for `recommendFreelancers`.
- [ ] **T-514 Remaining frontend mocks & cleanup.** Replace mocks in `FreelancersPage.js` / `PortfolioPage.js`; wire `getRecommendedFreelancers` UI; remove demo passwords; add `proposalCount` to `GET /api/jobs/my-jobs`.
- [ ] **T-515 SQL `SUM` / locked `wallets` row.** Replace in-memory withdrawal ledger stream sum with SQL aggregate + reconciliation check.
