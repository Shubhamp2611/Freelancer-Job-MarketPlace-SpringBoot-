# Freelancer Job Marketplace — Specification

> Single source of truth for the `Freelancer-Job-MarketPlace-SpringBoot-` monorepo (`Freelancing_Service/` + `freelancing-frontend/`). Derived directly from the current codebase; supersedes stale notes in `PROJECT_ROADMAP.md`.

## 1. Problem & Roles
Clients need a trustworthy way to post projects, review proposals, fund escrow, approve milestone deliverables, and release payouts. Freelancers need a single place to discover open jobs, submit proposals, deliver milestones, message clients in real time, and withdraw earnings.

**Roles (`com.marketplace.user.Role`):**
- `CLIENT` — posts/updates/cancels own jobs, views proposals on own jobs, accepts/rejects proposals, creates contracts, funds escrow via Razorpay, approves/requests revisions on milestones, completes contracts, rates freelancers.
- `FREELANCER` — browses/searches jobs, submits/withdraws proposals, submits milestone deliverables, reviews completed contracts, withdraws released earnings.
- `ADMIN` — views dashboard stats, financial reports, and user list; resolves disputed contracts (`ACTIVE | COMPLETED | CANCELLED`, with refund ledger entry on cancellation). Self-registration as `ADMIN` is blocked.
- `USER` — legacy enum value kept for compatibility; `AuthService.register()` requires `CLIENT` or `FREELANCER` (`T-104`).

## 2. Scope
**In-Scope (current platform + hardening backlog):**
- Stateless JWT auth + refresh tokens (`7d`), password reset token flow, email verification token flow.
- Role-based access control + resource ownership checks (`403 Forbidden` via `AccessDeniedException`).
- Job CRUD, filtered/paginated search (`keyword`, `type`, `minBudget`, `maxBudget`), explainable freelancer matching (`0–100` score).
- Proposal lifecycle (submit, accept with pessimistic job lock, reject, withdraw).
- Contracts, ordered milestones, Razorpay escrow initiation/verification/webhook + append-only `ledger_entries` with idempotency keys, withdrawals.
- Real-time contract chat over Spring WebSocket/STOMP (`/ws`, `/topic/contracts/{id}/messages`).
- Profile management & picture upload, dispute raising and admin resolution.
- Flyway migrations (`V1`–`V4`), Actuator `/actuator/health`, Springdoc OpenAPI, Docker Compose, GitHub Actions CI/CD.

**Out-of-Scope (do not build unless explicitly added to this spec):**
- Real-money payouts to bank accounts / UPI (only ledger withdrawal recording exists).
- OAuth / social login, 2FA, mobile apps, multi-currency conversion.
- New UI framework migrations or rewriting existing frontend state libraries.
- Kubernetes / microservice splitting.

## 3. Tech Stack
- **Backend (`Freelancing_Service/`):** Java `17`, Spring Boot `3.5.16`, Spring Data JPA / Hibernate, Spring Security (`jjwt` `0.11.5`), Spring Validation, Spring WebSocket/STOMP, Spring Actuator, Springdoc OpenAPI `2.8.17`, PostgreSQL, Flyway (`flyway-core`, `flyway-database-postgresql`), Lombok. Tests: Spring Boot Test, Spring Security Test, H2 (runtime/tests), Testcontainers (`postgresql`, `junit-jupiter`).
- **Frontend (`freelancing-frontend/`):** React `18.2.0`, Vite `6.0.11` (dev port `3000`, build output `build/`), React Router `6.20.1`, Redux Toolkit `1.9.7`, TanStack React Query `5.8.4`, Axios `1.6.2`, `@stomp/stompjs` `7.0.0`, MUI v5 (`@mui/material`, `@mui/icons-material`, `@mui/x-data-grid`, `@mui/x-date-pickers`), Tailwind CSS `3.4.19`, Framer Motion, Recharts, Lucide React, `react-hook-form`, `react-dropzone`.
- **Infra / CI:** `docker-compose.yml` (PostgreSQL 16 + backend), `Freelancing_Service/Dockerfile`, `.github/workflows/ci.yml` (backend tests, frontend build, Docker build, Render/Vercel deploy hooks).

## 4. Folder Structure
```
Freelancer-Job-MarketPlace-SpringBoot-/
  AGENTS.md
  PROJECT_ROADMAP.md
  docker-compose.yml
  .github/workflows/ci.yml
  spec/
    SPEC.md
    TASKS.md
  docs/
    EXPLAINER.md
    TESTING.md
  Freelancing_Service/
    pom.xml  Dockerfile  render.yaml  nginx.conf  .env.example
    src/main/java/com/marketplace/
      FreelancingServiceApplication.java
      admin/      AdminController.java
      auth/       AuthController, AuthService, AuthRequest/Response, RegistrationRequest/Response,
                  RefreshToken*, PasswordResetToken*, EmailVerificationToken*
      config/     WebSocketConfig, WebSocketAuthChannelInterceptor
      contract/   Contract*, Milestone*, ContractMessage*, *DTO, *Status, MessageType, PaymentStatus
      exception/  GlobalExceptionHandler
      job/        Job*, FreelancerMatchDTO, JobStatus, JobType
      payment/    PaymentController, PaymentService, LedgerEntry*, RazorpayGateway, HttpRazorpayGateway
      proposal/   Proposal*, ProposalStatus
      security/   SecurityConfig, SecurityUtil, JwtFilter, JwtUtil, CustomUserDetailsService, PasswordConfig
      tes/        TestController, UserTestController (@Profile("dev"))
      user/       ProfileController, User, UserProfileDTO, UserRepository, Role
    src/main/resources/
      application.properties  application-prod.properties
      db/migration/  V1__init.sql  V2__ledger.sql  V3__password_reset.sql  V4__user_profile_and_verification.sql
    src/test/java/com/marketplace/
      FreelancingServiceApplicationTests, HiringFlowAndSecurityTest,
      PostgresIntegrationTest, RazorpayEscrowSecurityTest, SecurityAndEndpointsTest, WebSocketSecurityTest
  freelancing-frontend/
    package.json  vite.config.mjs  index.html  vercel.json  tailwind.config.js
    src/
      App.js  index.js  theme.js
      api/          axiosConfig, stompClient, authAPI, jobAPI, proposalAPI, contractAPI, paymentAPI, profileAPI, adminAPI
      components/   auth/, common/, contracts/, jobs/, payments/, proposals/, test/
      contexts/     NotificationContext, ThemeContext
      hooks/        useAuth.js
      pages/        AdminDashboard, ClientDashboard, FreelancerDashboard, JobsPage, MyProposalsPage,
                    ContractsPage, ProfilePage, PortfolioPage, FreelancersPage, SettingsPage, etc.
      store/        store.js, slices/ (auth, contract, job, notification, proposal, user)
      utils/        constants, helpers, apiUtils, apiTester
```

## 5. Data Models (Flyway `V1`–`V4`)
- **`users` (`User`):** `id`, `name`, `email` (unique), `password` (bcrypt hash), `role`, `created_at`, `profile_picture_url`, `email_verified` (default `false`).
- **`refersh_token` (`RefreshToken`):** `id`, `user_id` (FK `users`), `token` (unique), `expiry_date`. *(Note: table name typo preserved from `V1__init.sql`.)*
- **`password_reset_tokens` (`PasswordResetToken`):** `id`, `user_id` (FK), `token` (unique), `expiry_date`, `used`.
- **`email_verification_tokens` (`EmailVerificationToken`):** `id`, `user_id` (FK), `token` (unique), `expiry_date`, `used`.
- **`jobs` (`Job`):** `id`, `title`, `description`, `status`, `type`, `budget` (`NUMERIC(38,2)`), `estimated_duration`, `freelancer_id` (nullable FK), `client_id` (FK), `skills_required`, `created_at`, `deadline`.
- **`proposals` (`Proposal`):** `id`, `job_id` (FK), `freelancer_id` (FK), `cover_letter`, `proposed_price`, `estimated_days`, `status`, `submitted_at`, `responded_at`, `client_message`.
- **`contracts` (`Contract`):** `id`, `proposal_id` (unique FK), `job_id` (unique FK), `client_id` (FK), `freelancer_id` (FK), `title`, `description`, `status`, `total_amount`, `platform_fee`, `freelancer_earnings`, `start_date`, `end_date`, `deadline`, `created_at`, `completed_at`, `cancelled_at`, `cancellation_reason`, `client_rating`, `freelancer_rating`, `client_review`, `freelancer_review`, `escrow_funded`, `escrow_funded_at`, `amount_paid_to_freelancer`, `amount_in_escrow`, `protection_period`.
- **`milestones` (`Milestone`):** `id`, `contract_id` (FK), `title`, `description`, `amount`, `status`, `due_date`, `completed_at`, `paid_at`, `deliverables`, `client_feedback`, `sequence`, `created_at`.
- **`contract_messages` (`ContractMessage`):** `id`, `contract_id` (FK), `sender_id` (FK), `message`, `send_at`, `is_read`, `read_at`, `attachment_url`, `attachment_name`, `type`.
- **`ledger_entries` (`LedgerEntry`):** `id`, `contract_id` (FK), `milestone_id` (nullable FK), `user_id` (nullable FK), `entry_type` (`ESCROW_HOLD | MILESTONE_RELEASE | PLATFORM_FEE | WITHDRAWAL | REFUND`), `amount`, `idempotency_key` (unique), `provider_reference`, `status` (`PENDING | COMPLETED`), `created_at`.

## 6. API Contract (current implementation)
Auth header: `Authorization: Bearer <jwt>` (stateless).

| Method | Path | Access | Purpose | Status |
|---|---|---|---|---|
| POST | `/api/auth/register` | public | Register user (blocks `ADMIN`), creates email token, returns tokens | 200 |
| POST | `/api/auth/login` | public | Authenticate user, returns access + refresh tokens | 200 |
| POST | `/api/auth/refresh-token` | public | Raw refresh token string in body -> new access token | 200 |
| POST | `/api/auth/forgot-password` | public | `?email=` creates 30-min reset token | 200 |
| POST | `/api/auth/reset-password` | public | JSON `{token, newPassword}` (min 6 chars) | 200 |
| POST | `/api/auth/verify-email` | public | `?token=` marks `email_verified=true` | 200 |
| GET | `/api/profile/me` | authenticated | Current user profile | 200 |
| PUT | `/api/profile` | authenticated | Update own `name` | 200 |
| POST | `/api/profile/picture` | authenticated | Multipart image upload (<= 2 MB, png/jpeg/webp) | 200 |
| GET | `/api/profile/freelancers` | authenticated | List freelancer profiles | 200 |
| GET | `/api/profile/clients` | authenticated | List client profiles | 200 |
| GET | `/api/jobs` | public | List all jobs (optional `?status=`) | 200 |
| GET | `/api/jobs/open` | public | List `OPEN` jobs (newest first) | 200 |
| GET | `/api/jobs/search` | public | Filtered/paginated search (`keyword`, `type`, `minBudget`, `maxBudget`, `page`, `size`, `sortBy`, `direction`) | 200 |
| GET | `/api/jobs/status/{status}` | public | Jobs by status | 200 |
| GET | `/api/jobs/{jobId}` | public | Single job detail | 200 |
| GET | `/api/jobs/my-jobs` | `ROLE_CLIENT` | Jobs posted by current client | 200 |
| POST | `/api/jobs` | `ROLE_CLIENT` | Create job | 200 |
| PUT | `/api/jobs/{jobId}` | `ROLE_CLIENT` (owner) | Update job (only while `OPEN`) | 200 |
| DELETE | `/api/jobs/{jobId}` | `ROLE_CLIENT` (owner) | Soft-cancel job (`CANCELLED`, only while `OPEN`) | 204 |
| GET | `/api/jobs/{jobId}/recommended-freelancers` | `ROLE_CLIENT` | Top 10 explainable matches (`0–100` score) | 200 |
| POST | `/api/proposals` | `FREELANCER` | Submit proposal (job must be `OPEN`, no duplicate, not own job) | 200 |
| GET | `/api/proposals` | `ROLE_ADMIN` | List all proposals (optional `?status=`) | 200 |
| GET | `/api/proposals/status/{status}` | `ROLE_ADMIN` | Proposals by status | 200 |
| GET | `/api/proposals/{proposalId}` | freelancer or job owner | Proposal detail | 200 |
| GET | `/api/proposals/job/{jobId}` | `CLIENT` (owner) | Proposals for a job | 200 |
| GET | `/api/proposals/my-proposals` | `FREELANCER` | Current freelancer's proposals | 200 |
| PUT | `/api/proposals/{proposalId}/accept` | `CLIENT` (owner) | Lock job row, accept one, set job `IN_PROGRESS`, reject others | 200 |
| PUT | `/api/proposals/{proposalId}/reject` | `CLIENT` (owner) | Reject pending proposal | 200 |
| PUT | `/api/proposals/{proposalId}/withdraw` | `FREELANCER` (owner) | Withdraw pending proposal | 200 |
| POST | `/api/contracts` | `CLIENT` (owner) | Create contract from `ACCEPTED` proposal (10% platform fee, default milestone if omitted) | 200 |
| GET | `/api/contracts/{contractId}` | client or freelancer | Contract detail | 200 |
| GET | `/api/contracts/my-contracts` | authenticated | Active contracts for current user | 200 |
| GET | `/api/contracts/{contractId}/milestones` | client or freelancer | Milestones ordered by `sequence` | 200 |
| PUT | `/api/contracts/milestones/{milestoneId}/submit` | `FREELANCER` (owner) | Submit deliverables (requires `ACTIVE` + `escrowFunded`) | 200 |
| PUT | `/api/contracts/milestones/{milestoneId}/approve` | `CLIENT` (owner) | Mark `PAID`, deduct 10% `PLATFORM_FEE`, credit net `MILESTONE_RELEASE`, release escrow | 200 |
| PUT | `/api/contracts/milestones/{milestoneId}/request-revision` | `CLIENT` (owner) | Move `SUBMITTED` -> `REVISION_REQUESTED` | 200 |
| PUT | `/api/contracts/{contractId}/complete` | `CLIENT` (owner) | Complete contract once all milestones are `PAID`/`COMPLETED` (rating 1–5) | 200 |
| PUT | `/api/contracts/{contractId}/review` | `FREELANCER` (owner) | Review completed contract (rating 1–5) | 200 |
| POST | `/api/contracts/{contractId}/messages` | client or freelancer | Save + broadcast via STOMP `/topic/contracts/{id}/messages` | 200 |
| GET | `/api/contracts/{contractId}/messages` | client or freelancer | Message history ordered by `sendAt` | 200 |
| PUT | `/api/contracts/{contractId}/dispute` | client or freelancer | Raise dispute on `ACTIVE` contract | 200 |
| POST | `/api/payments/escrow/{contractId}` | client | Create Razorpay escrow order (or `order_test_*` in `dev`) | 200 |
| POST | `/api/payments/escrow/{contractId}/verify` | client | Verify HMAC signature + captured payment -> fund escrow | 200 |
| POST | `/api/payments/webhook/razorpay` | public (HMAC verified) | Handle `payment.captured` webhook idempotently | 200 |
| GET | `/api/payments/history` | authenticated | User's `ledger_entries` newest first | 200 |
| POST | `/api/payments/withdraw` | authenticated | Withdraw up to `released - withdrawn` (supports `Idempotency-Key`) | 200 |
| GET | `/api/admin/dashboard` | `ROLE_ADMIN` | Aggregate counts | 200 |
| GET | `/api/admin/financials` | `ROLE_ADMIN` | Total value, funded count, completed count | 200 |
| GET | `/api/admin/users` | `ROLE_ADMIN` | List all user profiles | 200 |
| PUT | `/api/admin/contracts/{contractId}/resolve-dispute` | `ROLE_ADMIN` | Resolve `DISPUTED` -> `ACTIVE | COMPLETED | CANCELLED` (refund ledger on cancel) | 200 |
| GET | `/actuator/health` | public | Health check | 200 |
| WS | `/ws` | STOMP (JWT interceptor) | Real-time broker `/topic`, app prefix `/app` | — |

## 7. Business Rules
1. `Role.ADMIN` cannot self-register.
2. Only job owners can update/cancel a job (only while `OPEN`), view its proposals, or accept/reject them.
3. Accepting a proposal acquires a pessimistic write lock (`JobRepository.findByIdForUpdate`), marks the proposal `ACCEPTED`, assigns the freelancer, sets job `IN_PROGRESS`, and rejects all other `PENDING` proposals.
4. Contract creation calculates `platformFee = 10%` (`RoundingMode.HALF_UP`) and `freelancerEarnings = totalAmount - platformFee` using `BigDecimal`. If custom milestones are passed, their sum must equal `totalAmount`.
5. Escrow funding requires a `COMPLETED` `ESCROW_HOLD` ledger entry (verified via Razorpay `/verify` or HMAC-signed webhook) and moves `PENDING` milestones to `IN_PROGRESS`.
6. Milestone release, platform fee deduction, escrow hold, withdrawal, and dispute refund are idempotent via unique `ledger_entries.idempotency_key`. On each milestone release (`T-004`), deduct the 10% platform fee, record a `PLATFORM_FEE` ledger entry, and credit the freelancer's `MILESTONE_RELEASE` with net earnings (`milestone.amount - fee`).
7. Withdrawals cannot exceed `sum(MILESTONE_RELEASE) - sum(WITHDRAWAL)` for the user.
8. Only `DISPUTED` contracts can be resolved by `ADMIN`; cancellation refunds any remaining `amountInEscrow`.

## 8. Validation & Error Shape
- Request DTO validation uses Jakarta Bean Validation (`@Valid`).
- `GlobalExceptionHandler` (`@RestControllerAdvice`) returns:
  ```json
  {
    "timestamp": "2026-12-29T11:00:00Z",
    "status": 400,
    "error": "Bad Request",
    "message": "field: error message"
  }
  ```
- Mappings: `AccessDeniedException` -> `403`, `MethodArgumentNotValidException` -> `400`, `RuntimeException` -> `400` *(broad — domain exceptions optional future cleanup)*, `Exception` -> `500` *(logs stack trace server-side via SLF4J, returns `"An unexpected error occurred"`).*

## 9. Environment Variables (placeholders only)
- **Backend / Docker Compose:** `DB_URL` / `DATABASE_URL`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION_MS`, `CORS_ALLOWED_ORIGINS`, `BACKEND_PORT`, `PORT`, `JPA_DDL_AUTO`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_CURRENCY`.
- **Frontend:** `VITE_API_URL` (defaults to deployed Render URL if unset).

## 10. Acceptance Checklist
- [ ] `.env.example` contains placeholders only (no real Neon/DB credentials) and exposed credentials are rotated
- [ ] Register/login/refresh work for `CLIENT` and `FREELANCER`; `ADMIN` self-register blocked; `401` triggers refresh retry in frontend
- [ ] Non-admins cannot access `GET /api/proposals` or `GET /api/proposals/status/{status}` (`403`)
- [ ] Job CRUD, search filters, pagination, and `/recommended-freelancers` work with proper ownership guards
- [ ] Concurrent proposal acceptance allows only one winner; others become `REJECTED`
- [ ] Contract creation, Razorpay escrow verify/webhook, milestone submit/revision/approve, complete, review, and withdrawal ledger math are accurate and idempotent
- [ ] STOMP WebSocket chat delivers messages only to contract participants
- [ ] Dispute raise and admin resolution (with `REFUND` ledger entry) work end-to-end
- [ ] `./mvnw test` passes in `Freelancing_Service/` and `npm run build` passes in `freelancing-frontend/`
- [ ] `GlobalExceptionHandler` returns generic message on `500` and proper `404`/`409` statuses where applicable
- [ ] Fresh `docker compose up --build` starts cleanly with Flyway `validate`

## 11. Known Limitations & Risks
*(Resolved in Phases 0–3: `.env.example` sanitized; `ROLE_ADMIN` enforced on `GET /api/proposals*`; `app.cors.allowed-origins` & `app.file.upload-dir` externalized with magic-byte validation & `UploadResourceConfig`; `GlobalExceptionHandler` masks `500` errors; `PLATFORM_FEE` deducted on milestone release; `computeLedgerRefundable` caps cancellation refunds; `verifyEscrowPayment` calls Razorpay outside DB lock; `@JsonIgnore` on `User.password`; milestone ledger write centralized in `ContractService.recordMilestoneRelease`; Razorpay Checkout + `/verify` wired in UI; live chat/wallet/admin/disputes/reset UI wired.)*

1. **Previously exposed Neon credentials in Git history:** `Freelancing_Service/.env.example` was sanitized, but old values stay in Git history — **must rotate the Neon DB password in Neon Console + Render**.
2. **Ephemeral local disk uploads:** Profile pictures are saved under `uploads/profiles/` on local disk (lost on Render container restart). Replace with S3/GCS/Cloudinary for production.
3. **Email delivery not wired:** `forgotPassword` and `register` create DB tokens and HTML templates exist in `resources/templates/`, but no mail sender is configured/called.
4. **Legacy schema/route quirks:** `refersh_token` table typo in `V1__init.sql`; `AuthController.register` returns `200` instead of `201`; `AuthService.resetPassword()` enforces min 6 chars while `RegistrationRequest` enforces min 8; `PaymentController.withdraw` picks an arbitrary contract FK from user history.
5. **No automated frontend unit tests:** Frontend gate uses `npm run build` + live Chrome QA (`T-203`).
6. **Remaining frontend polish/mocks:** `FreelancersPage.js` and `PortfolioPage.js` still contain mock data; `getRecommendedFreelancers` has no UI page yet; some non-contract pages still show `$`; `ProfilePage.js` displays `0 Jobs` because `/api/profile/me` omits job counts; `Login.js` demo buttons & `TEST_CREDENTIALS.js` contain demo credential literals.
7. **Rate limiting properties** in `application-prod.properties` are defined but not enforced in code.
8. **Token storage:** Frontend stores JWT and refresh token in `localStorage` (XSS trade-off vs `HttpOnly` cookies).
9. **Single-JVM WebSocket broker & chat outbox:** `WebSocketConfig` uses `enableSimpleBroker` (doesn't fan out across multiple backend replicas) and `ContractService.sendMessage` broadcasts inside `@Transactional`.
10. **Broad `RuntimeException` -> `400` mapping** in `GlobalExceptionHandler` (no distinct `404`/`409` domain exceptions yet).

---

## 12. V2 Roadmap Specification (Added After Phase 4)

> Grounded directly in the current schema (`V1`–`V4`) and code audit. Do not start V2.1 schema migration without updating/confirming `V5` migration checkpoint.

### V2.0 — Bug Fixes & UI Polish (Low Risk)
- `Contract.setFreelancerRating()` must validate `freelancerRating` (fixes copy-paste bug that validated `clientRating`).
- `AuthService.resetPassword()` must enforce min `8` characters to match `RegistrationRequest.password`.
- Replace remaining `$` currency displays with `₹` (`JobsPage.js`, `JobDetails.js`, `FreelancerDashboard.js`, `ProfilePage.js`) and remove hardcoded nav badge counts (`Header.js`: `'24'`, `'3'`, `messagesCount = 3`).
- Hide `Create Contract` button in `JobDetails.js` once an `ACTIVE`/`COMPLETED`/`DISPUTED` contract exists for the job.

### V2.1 — Per-Milestone Escrow & Cancellation (High Risk, Flyway `V5`)
- **Schema (`V5__milestone_escrow_and_constraints.sql`):**
  - Add `escrow_funded BOOLEAN NOT NULL DEFAULT FALSE`, `escrow_funded_at TIMESTAMP(6)`, `cancelled_at TIMESTAMP(6)` to `milestones`.
  - Add partial unique index: `CREATE UNIQUE INDEX uq_one_accepted_per_job ON proposals(job_id) WHERE status = 'ACCEPTED';` (Postgres safety net alongside `findByIdForUpdate`).
  - Existing `ledger_entries.milestone_id` nullable FK (`V2__ledger.sql`) is reused without rewriting the table.
- **Contract setter safety:** Make `Contract.setEscrowFunded` and `Contract.setAmountPaidToFreelancer` pure setters (remove hidden overwrites of `amountInEscrow`).
- **New Endpoints (keeping contract-level `/escrow/{contractId}` for backwards compatibility):**
  - `POST /api/payments/escrow/milestones/{milestoneId}` (`CLIENT` owner) — create Razorpay order for `milestone.amount`, write `PENDING` `ESCROW_HOLD` (`escrow-init-m-{milestoneId}`).
  - `POST /api/payments/escrow/milestones/{milestoneId}/verify` (`CLIENT` owner, `TxType.NOT_SUPPORTED`) — verify HMAC + `fetchPayment()` outside DB lock, write `COMPLETED` `ESCROW_HOLD` (`escrow-hold-m-{milestoneId}`), set `milestone.escrowFunded = true` and `status = IN_PROGRESS`.
  - `POST /api/contracts/milestones/{milestoneId}/cancel` (`CLIENT` owner or `ADMIN`) — allowed only in `PENDING`/`IN_PROGRESS`; refunds strictly `min(milestone.amount, ledger ESCROW_HOLD - MILESTONE_RELEASE - PLATFORM_FEE - REFUND)` for that `milestone_id`.
- **Submit guard:** `submitMilestone` requires `milestone.escrowFunded == true` (or legacy `contract.escrowFunded == true`).

### V2.2 — Production Hardening
- Hash refresh tokens (SHA-256) with multi-device sessions and rotation (optional `HttpOnly; Secure; SameSite` cookie).
- Transactional Outbox (`V6` `outbox_events`) + `@Scheduled` mail sender; move STOMP `convertAndSend` to `@TransactionalEventListener(AFTER_COMMIT)`.
- Pre-signed S3 / Cloudflare R2 uploads replacing local disk `uploads/`.
- Enforce `rate-limiting.*` properties (Bucket4j on `/auth/*`, `/payments/*`, `/profile/picture`, `/jobs/search`) + MDC `requestId` logging.

### V2.3 — Scale & Remaining Real UI
- Replace leading-`%` `LIKE` search in `JobRepository.searchJobsFiltered()` with Postgres `tsvector` + GIN index; eliminate N+1 loop in `JobService.recommendFreelancers()` with one SQL aggregate query.
- Replace mock data in `FreelancersPage.js` / `PortfolioPage.js`; wire `jobAPI.getRecommendedFreelancers(jobId)` into `JobDetails.js`; remove demo passwords from `Login.js` / `TEST_CREDENTIALS.js`.
- Replace in-memory `PaymentService.withdraw()` ledger sum with SQL `SUM` / locked `wallets` row + daily reconciliation.
