# TASKS — execute in order

Legend: execute one task at a time following `AGENTS.md`. Check `[x]` only after its `"Done when:"` check passes.
`REVIEW GATE` = stop, summarize, wait for human approval.
After EVERY task: update `docs/EXPLAINER.md`, run the relevant check, and commit.

## Phase 0 — Baseline & Immediate Risk Fixes
- [x] **T-001 Scaffold & existing baseline.** Monorepo already contains `Freelancing_Service/` (Spring Boot `3.5.16`, Flyway `V1`–`V4`, Docker), `freelancing-frontend/` (React `18` + Vite `6`), `docker-compose.yml`, and `.github/workflows/ci.yml`.
  Done when: existing structure is audited and captured in `spec/SPEC.md`.
- [x] **T-002 Sanitize `.env.example` & verify git hygiene.** Replace real-looking Neon DB URL/username/password in `Freelancing_Service/.env.example` with safe placeholder values and document credential rotation for the user.
  Done when: `Freelancing_Service/.env.example` has placeholders only and no secrets appear in tracked config files.
- [ ] **T-003 Align `PROJECT_ROADMAP.md` (or mark superseded).** Update stale MySQL/Flyway/duplicate WebSocket notes in `PROJECT_ROADMAP.md` to match PostgreSQL + `spec/SPEC.md`.
  Done when: roadmap references PostgreSQL and accurately reflects Flyway `V1`–`V4` and WebSocket status.

## Phase 0.5: Money fixes (before Phase 1)
- [ ] **T-004 Deduct the platform fee on each milestone release.**
  Done when: a test shows a freelancer can't withdraw more than their earnings, and a `PLATFORM_FEE` entry is recorded.
- [ ] **T-005 Check admin refunds after a partial release.**
  Done when: a test shows released money is never refunded.
- [ ] **T-006 Wire Razorpay test Checkout and `/verify` into the UI.**
  Done when: success shows only after the server confirms funding.

**REVIEW GATE 0: human makes a test-mode payment in the browser.**

## Phase 1 — Backend Hardening
- [ ] **T-101 Tighten `GlobalExceptionHandler`.** Return a generic message on `500` (log exception server-side), avoid exposing internal messages, and preserve `403`/`400` structured JSON shape. Optionally introduce domain exceptions for `404`/`409` if keeping the diff small.
  Done when: unhandled `Exception` returns `500` without leaking internal exception messages.
- [ ] **T-102 Lock down `ProposalController` admin routes.** Restrict `GET /api/proposals` and `GET /api/proposals/status/{status}` to `ROLE_ADMIN` (in both `SecurityConfig` and/or controller guard), and verify `GET /api/jobs/status/{status}` access rule matches `SPEC.md`.
  Done when: non-admin calls to `GET /api/proposals` return `403 Forbidden`, while `ADMIN` succeeds.
- [ ] **T-103 Externalize CORS & upload path config.** Wire `SecurityConfig.corsConfigurationSource()` (and `WebSocketConfig` origins) to `app.cors.allowed-origins` with localhost default for dev; wire `ProfileController.uploadProfilePicture()` to `app.file.upload-dir`, validate file magic bytes (PNG/JPEG/WebP), and use safe filenames.
  Done when: CORS origins and upload directory come from configuration and spoofed content types are rejected.
- [ ] **T-104 Auth hardening.** Check `AuthService.register()` default role behavior (`USER` vs requiring `CLIENT | FREELANCER`), prevent `forgotPassword` from enumerating missing accounts (`"sent if account exists"` should not throw 400 when email is absent), and consider documenting/wiring mail delivery if desired.
  Done when: unknown email on `/forgot-password` returns the same `200` generic message as a known email.
- [ ] **T-105 Deduplicate milestone ledger write.** Route `ContractService.approveMilestone()` through `PaymentService.recordMilestoneRelease()` (or a shared ledger helper to avoid circular beans) so ledger recording lives in one place.
  Done when: milestone approval still writes one idempotent `MILESTONE_RELEASE` entry with zero circular dependency errors.

**REVIEW GATE 1 — backend hardening.** Human reviews diffs, runs API checks, reads updated `docs/EXPLAINER.md`.

## Phase 2 — Automated Tests
- [ ] **T-201 Run & verify existing backend suite.** Run `./mvnw test` in `Freelancing_Service/` and record actual pass/fail output (note whether Docker is required for `PostgresIntegrationTest`).
  Done when: exact test results are recorded honestly with any failures logged.
- [ ] **T-202 Add regression tests for Phase 1 fixes.** Cover non-admin `403` on `GET /api/proposals`, `500` error masking, `/forgot-password` non-enumeration, and spoofed image upload rejection.
  Done when: new tests pass under `./mvnw test`.
- [ ] **T-203 Add frontend smoke test check (optional — ask before adding test deps).** Confirm with human whether to add Vitest + React Testing Library or keep `npm run build` + manual QA as the frontend gate.
  Done when: decision recorded in `docs/EXPLAINER.md` and `npm run build` passes.

**REVIEW GATE 2 — tests green.**

## Phase 3 — Frontend Alignment & Polish
- [ ] **T-301 Verify API contract alignment.** Confirm frontend API wrappers (`src/api/*.js`) match backend endpoints, HTTP methods, and error shapes (`message` field), especially `axiosConfig.js` refresh retry and `paymentAPI.js`.
  Done when: zero mismatched endpoint paths or broken error reads in `src/api/`.
- [ ] **T-302 End-to-end UI flow check.** Verify role guards, loading/error/empty states, and UX across: Register/Login -> Job Post -> Search -> Proposal -> Accept -> Contract -> Escrow -> Submit/Approve Milestone -> STOMP Chat -> Complete/Review -> Dispute/Admin Resolve.
  Done when: all flows work cleanly in the browser against the local backend.

**REVIEW GATE 3 — end-to-end demo in the browser.**

## Phase 4 — Final Quality & Release Prep
- [ ] **T-401 Complete `docs/TESTING.md`.** Verify every row matches `spec/SPEC.md` Section 10; human fills actual test results.
- [ ] **T-402 Finalize `docs/EXPLAINER.md`.** Ensure all modified files, request lifecycles, decisions, and interview Q&As reflect the final code.
- [ ] **T-403 Update/verify root `README.md` & fresh-clone check.** Document architecture, setup, env vars (placeholders only), how to run backend/frontend/Docker/tests, and known limitations from `SPEC.md` Section 11. Test a fresh setup cleanly.
- [ ] **T-404 CI/CD & deployment check.** Confirm `.github/workflows/ci.yml` passes, Docker healthcheck stays green, and Render/Vercel environment variables are configured (including rotated Neon DB credentials).

**FINAL GATE — human reviews, confirms manual QA in `docs/TESTING.md`, and ships.**
