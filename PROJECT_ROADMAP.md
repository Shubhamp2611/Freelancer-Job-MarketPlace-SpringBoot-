# Freelancer Job Marketplace — Project State & Roadmap

> Single source of truth covering what is already built, what was fixed, and the 4-phase roadmap to make the platform production-ready.

---

## 1. Current State & Verification

- **Backend (`Freelancing_Service`)**: Compiles and starts cleanly on Spring Boot `3.2.0` / Java `17`. All **4** backend tests pass (`./mvnw test` using H2 in-memory DB).
- **Frontend (`freelancing-frontend`)**: Builds cleanly on React `18.2.0` / CRA (`npm run build` exits `0`, `310.33 kB` gzipped JS bundle, with non-blocking ESLint warnings).

---

## 2. Architecture & What Is Built

### Backend (`Freelancing_Service`)
- **Stack**: Spring Boot `3.2.0`, Java `17`, Spring Data JPA / Hibernate `6.3.1`, Spring Security (stateless JWT via `jjwt` `0.11.5`), Spring Validation, MySQL (`mysql-connector-j`), H2 (tests), Lombok.
- **Domain Model**:
  - `User` (`id`, `name`, `email`, `password`, `role`: `CLIENT | FREELANCER | ADMIN | USER`, `createdAt`)
  - `RefreshToken` (`id`, `token`, `expiryDate`, `user`)
  - `Job` (`id`, `title`, `description`, `status`, `type`, `budget`, `estimatedDuration`, `skillsRequired`, `client`, `assignedFreelancer`, `createdAt`, `deadline`)
  - `Proposal` (`id`, `job`, `freelancer`, `coverLetter`, `proposedPrice`, `estimatedDays`, `status`, `submittedAt`, `respondedAt`, `clientMessage`)
  - `Contract` (`id`, `proposal`, `client`, `freelancer`, `job`, `title`, `description`, `status`, `totalAmount`, `escrowFunded`, `startDate`, `deadline`, ratings/reviews)
  - `Milestone` (linked to `Contract`, ordered by `sequence`, tracks deliverables, approval, revision requests)
  - `ContractMessage` (`id`, `contract`, `sender`, `message`, `sendAt`, `isRead`, `readAt`, `attachmentUrl`, `attachmentName`, `type`)
- **Implemented APIs**:
  - `AuthController` (`/api/auth/register`, `/login`, `/refresh-token`)
  - `ProfileController` (`/api/profile/me`, `/api/profile`, `/freelancers`, `/clients`)
  - `AdminController` (`/api/admin/dashboard`, `/financials`, `/users`)
  - `JobController` (`/api/jobs`, `/open`, `/my-jobs`, `/{jobId}`, `/search`)
  - `ProposalController` (`/api/proposals`, `/{id}`, `/job/{jobId}`, `/my-proposals`, `/{id}/accept|reject|withdraw`)
  - `ContractController` (`/api/contracts`, `/{id}`, `/my-contracts`, `/{id}/milestones`, `/{id}/fund-escrow`, `/milestones/{id}/submit|approve|request-revision`, `/{id}/complete`, `/{id}/review`, `/{id}/messages`)

### Frontend (`freelancing-frontend`)
- **Stack**: React `18.2.0`, Create React App (`react-scripts` `5.0.1`), React Router `6.20.1`, Redux Toolkit, TanStack React Query, Axios `1.6.2`, Material UI v5, Tailwind CSS `3.4`, Framer Motion, Recharts, Lucide React.
- **Structure**:
  - `src/api/`: `axiosConfig.js` (Bearer auth, duplicate request cancellation, `401` refresh-token retry) + `authAPI`, `jobAPI`, `proposalAPI`, `contractAPI`, `paymentAPI`, `profileAPI`, `adminAPI`.
  - `src/store/`: Redux slices (`auth`, `job`, `proposal`, `contract`, `notification`, `user`).
  - `src/pages/` & `src/components/`: Role-protected dashboards (`AdminDashboard`, `ClientDashboard`, `FreelancerDashboard`), job/proposal/contract/milestone/escrow flows, profile, portfolio, settings, and connection test.

---

## 3. Recent Fixes & Improvements Completed

1. **Startup-Blocking Bugs Fixed**:
   - Changed `Contract.proposal` from `@OneToMany` to `@OneToOne`.
   - Fixed `ContractMessageRepository.findByContractOrderBySentAtAsc` → `findByContractOrderBySendAtAsc` to match `ContractMessage.sendAt`.
2. **Security & Access Control**:
   - Fixed `SecurityConfig.java` route ordering so `/api/jobs/my-jobs` requires `ROLE_CLIENT` and public job routes are restricted to `HttpMethod.GET`.
   - Blocked `Role.ADMIN` self-registration in `AuthService.register()`.
   - Added `try/catch` in `JwtFilter` so malformed/expired JWTs do not crash requests.
   - Tightened `ProtectedRoute.js` so missing `userRole` redirects to `/login`.
3. **Missing Endpoints & Error Handling**:
   - Added `ProfileController`, `UserProfileDTO`, `AdminController`, `GET /api/jobs`, and `GET /api/contracts/{contractId}/milestones`.
   - Updated `GlobalExceptionHandler` to `@RestControllerAdvice` returning structured JSON errors (`timestamp`, `status`, `error`, `message`).
4. **Frontend Alignment & Tests**:
   - Added `401` refresh-token retry in `axiosConfig.js` and aligned `paymentAPI.js` with `ContractController`.
   - Fixed missing `@mui/icons-material` imports in `MyProposalsPage.js`, `ProfilePage.js`, and `SettingsPage.js` so `npm run build` succeeds.
   - Added H2-backed MockMvc tests in `SecurityAndEndpointsTest.java` and fixed `FreelancingServiceApplicationTests.java`.

---

## 4. Production Roadmap (4 Phases)

> **Core Goal**: Make one hiring flow trustworthy end-to-end:
> `post job → proposal → contract → fund milestone → deliver → approve → payout → review`

### Phase 1: Foundation
- [x] Move JWT secret (`JwtUtil.java` now reads `jwt.secret` / `JWT_SECRET` env var) and Docker DB credentials to environment variables.
- [x] Profile-gate `com.marketplace.tes` (`TestController`, `UserTestController` annotated with `@Profile("dev")`).
- [x] Upgrade Spring Boot (`3.2.0` → `3.5.16` completed; `4.x` on Java 25 next).
- [x] Migrate frontend from deprecated Create React App (`react-scripts`) to **Vite** (`vite.config.mjs`, `index.html`, `VITE_API_URL`).
- [ ] Add **Flyway** for database migrations.
- [x] Add **Docker Compose** (`docker-compose.yml` + `Freelancing_Service/Dockerfile`) and **CI** (`.github/workflows/ci.yml`) to run backend tests and frontend build on every push.

### Phase 2: Correctness & Security
- [x] Audit and enforce resource ownership on every endpoint (returns `403 Forbidden` via `AccessDeniedException` on IDOR attempts across jobs, proposals, contracts, milestones, and messages).
- [x] Enforce explicit state-machine transitions for `Job`, `Proposal`, `Contract`, and `Milestone` statuses (fixed `rejectProposal`/`withdrawProposal` statuses, `fundEscrow` → `IN_PROGRESS`, `approveMilestone` → `PAID`, `completeContract` / `submitReview` / `deleteJob` guards).
- [x] Ensure `BigDecimal` is used consistently for all money calculations (`platformFee`, `freelancerEarnings`, `amountInEscrow`, `amountPaidToFreelancer`), wrap proposal acceptance in `@Transactional`, and add pessimistic write locking (`JobRepository.findByIdForUpdate`) so two proposals cannot both be accepted for the same job.
- [x] Add integration tests against real MySQL using **Testcontainers** (`MySqlIntegrationTest.java` with Flyway + `ddl-auto=validate`).

### Phase 3: Real Product Features
- [x] **Payments (Razorpay test mode)**: Added `V2__ledger.sql`, `LedgerEntry`, `PaymentService` (HMAC-SHA256 webhook verification + idempotency keys), and `PaymentController` (`/api/payments/escrow/{id}`, `/webhook/razorpay`, `/history`, `/withdraw`), wired into `ContractService.approveMilestone`.
- [ ] **Real-time Chat & Notifications**: Implement Spring WebSocket/STOMP on the backend and replace `socket.io-client` on the frontend with a STOMP client.
- [x] **Password Reset & Filtered Search**: Added `V3__password_reset.sql`, `PasswordResetToken`, `/api/auth/forgot-password`, `/api/auth/reset-password`, and filtered/paginated `/api/jobs/search` (`type`, `minBudget`, `maxBudget`, `keyword`).
- [x] **Real-time Chat & Notifications**: Added Spring WebSocket/STOMP (`WebSocketConfig`, `/ws`, `SimpMessagingTemplate` broadcast on `ContractService.sendMessage`) and replaced `socket.io-client` with `@stomp/stompjs` (`src/api/stompClient.js`).
- [x] **File Uploads, Email Verification & Admin Disputes**: Added `V4__user_profile_and_verification.sql`, `POST /api/profile/picture`, `POST /api/auth/verify-email`, `PUT /api/contracts/{id}/dispute`, and `PUT /api/admin/contracts/{id}/resolve-dispute` (with `REFUND` ledger entry on cancellation).

### Phase 4: Production & Standing Out
- [x] **Health Checks & OpenAPI Docs**: Added `spring-boot-starter-actuator` (`/actuator/health`), Docker `HEALTHCHECK`, and `springdoc-openapi-starter-webmvc-ui` (`/v3/api-docs`, `/swagger-ui.html`).
- [x] **Explainable Freelancer–Job Matching**: Added `GET /api/jobs/{jobId}/recommended-freelancers` (`FreelancerMatchDTO` with 0–100 score and plain-English explanation).
- [ ] **Deployment & Spring Boot 4.x**: Deploy with Docker + HTTPS + automated DB backups, and upgrade Spring Boot `3.5.16` → `4.x` (on Java 25).

---

## 5. Immediate Next Step (Starting Phase 1)
1. Configure a persistent `jwt.secret` and DB credentials via environment variables.
2. Profile-gate (`@Profile("dev")`) or remove `com.marketplace.tes`.
3. Add `Dockerfile` + `docker-compose.yml` + Flyway initial migration.
