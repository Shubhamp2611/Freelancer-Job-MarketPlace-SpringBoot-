# Manual Testing Checklist

Mapped directly from `spec/SPEC.md` Section 10. Start PostgreSQL + backend (`docker compose up` or `./mvnw spring-boot:run` in `Freelancing_Service/`) and frontend (`npm run dev` in `freelancing-frontend/`).

| # | Check | Steps | Expected | Result (Human) |
|---|---|---|---|---|
| 1 | `.env.example` secret hygiene | Inspect `Freelancing_Service/.env.example` and confirm credentials were rotated in Neon. | Placeholders only; no real DB URL/username/password committed. | |
| 2 | Register, login & `ADMIN` block | Register a `CLIENT` and `FREELANCER`, log in, try registering with `"role": "ADMIN"`, wait/expire token to trigger refresh retry. | Both roles authenticate; `ADMIN` self-register rejected (`400`); frontend refreshes token seamlessly on `401`. | |
| 3 | Proposal admin route guard | As `FREELANCER` or `CLIENT`, call `GET /api/proposals` and `GET /api/proposals/status/PENDING`; repeat as `ADMIN`. | Non-admins get `403 Forbidden`; `ADMIN` gets `200`. | |
| 4 | Job CRUD, search & matching | As `CLIENT`, create/update/cancel job. Search with `keyword`, `type`, `minBudget`, `maxBudget`, pagination. Call `/api/jobs/{id}/recommended-freelancers`. Try updating another client's job. | Owner CRUD works; filters paginate properly; matches return 0–100 scores + explanations; non-owner gets `403`. | |
| 5 | Proposal submit & race-safe accept | Submit proposals from 2 freelancers to 1 job; submit duplicate; accept one (or trigger 2 concurrent accepts). | Duplicate blocked; only 1 accepted, job -> `IN_PROGRESS`, other `PENDING` proposals -> `REJECTED`. | |
| 6 | Contract, Razorpay escrow & milestones | Create contract from accepted proposal, initiate/verify escrow (or signed test webhook), submit milestone, request revision, re-submit, approve, complete, review. Try submitting before funding escrow. | 10% fee math exact (`BigDecimal`); pre-escrow submit blocked; duplicate webhook ignored; `MILESTONE_RELEASE` ledger entry written once. | |
| 7 | Withdrawal ledger math | As `FREELANCER`, call `POST /api/payments/withdraw` for <= available balance (twice with same `Idempotency-Key`), then above available balance. | First succeeds once; duplicate key is idempotent; over-withdraw rejected. | |
| 8 | Real-time STOMP chat & isolation | Connect 2 contract participants to `/ws` and post messages; try fetching/posting as a 3rd user. | Messages arrive live on `/topic/contracts/{id}/messages`; non-participant gets `403`. | |
| 9 | Dispute & admin resolution | Raise dispute on `ACTIVE` contract as participant; resolve as `CANCELLED` using `ADMIN`. | Contract -> `DISPUTED` -> `CANCELLED`; `REFUND` ledger entry created for remaining escrow; escrow balance -> `0`. | |
| 10 | Error masking & validation | Send invalid DTO fields; trigger an unexpected server error (`500`). | Validation returns `400` with structured JSON; `500` does not leak internal exception message or stack trace. | |
| 11 | Automated checks & Docker | Run `./mvnw test` (`Freelancing_Service/`), `npm run build` (`freelancing-frontend/`), and `docker compose up --build`. | Tests pass, Vite build exits `0`, containers start healthy with Flyway `validate`. | |
