# Freelancer Job Marketplace

Full-stack monorepo combining a **Spring Boot 3.5.16 (Java 17)** REST/WebSocket API (`Freelancing_Service/`) and a **React 18 + Vite 6** frontend (`freelancing-frontend/`).

## Architecture

```
Browser (React 18 + Vite 6)
   |-- Axios (Bearer JWT + 401 refresh retry) --> Spring Security FilterChain
   |                                                |-- JwtFilter -> Controller -> Service -> JPA Repo -> PostgreSQL (Flyway V1-V4)
   |                                                +-- GlobalExceptionHandler (generic 500s, structured JSON)
   +-- STOMP / WebSocket (/ws) -----------------> WebSocketAuthChannelInterceptor -> /topic/contracts/{id}/messages
```

- **Backend:** Java `17`, Spring Boot `3.5.16`, Spring Data JPA / Hibernate (`validate`), Spring Security (`jjwt`), WebSocket/STOMP, Flyway (`V1`–`V4`), PostgreSQL 16 (H2 + Testcontainers in tests), Razorpay escrow verification & HMAC webhooks, Spring Actuator (`/actuator/health`), Springdoc OpenAPI (`/swagger-ui.html`).
- **Frontend:** React `18.2.0`, Vite `6.0.11`, React Router `6`, Redux Toolkit, TanStack React Query `5`, Axios, `@stomp/stompjs`, MUI v5, Tailwind CSS `3`.
- **Docs & Spec:** [spec/SPEC.md](spec/SPEC.md) (source of truth), [spec/TASKS.md](spec/TASKS.md), [docs/EXPLAINER.md](docs/EXPLAINER.md), [docs/TESTING.md](docs/TESTING.md), [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md).

## Key Features
- Stateless JWT auth + refresh tokens (`7d`), password reset & email verification tokens (`ADMIN` self-registration blocked).
- Role-based access control (`CLIENT`, `FREELANCER`, `ADMIN`) + ownership checks (`403 Forbidden`).
- Job CRUD, filtered/paginated search (`GET /api/jobs/search`), and explainable freelancer matching (`GET /api/jobs/{id}/recommended-freelancers`).
- Concurrency-safe proposal acceptance (pessimistic write lock via `JobRepository.findByIdForUpdate`).
- Contracts, ordered milestones, Razorpay Checkout + server-side `/verify` & HMAC webhook, append-only `ledger_entries` (`ESCROW_HOLD`, `MILESTONE_RELEASE`, `PLATFORM_FEE`, `WITHDRAWAL`, `REFUND`) with idempotency keys, 10% platform fee deduction with rounding reconciliation, race-safe withdrawals, and capped cancellation refunds.
- Real-time contract chat over STOMP/WebSocket, dispute raising & admin resolution, profile picture uploads (magic-byte validated PNG/JPEG/WebP), and live admin dashboard (`/admin`).

## Repository Structure

```
Freelancer-Job-MarketPlace-SpringBoot-/
  Freelancing_Service/    # Spring Boot 3.5.16 backend, Flyway migrations, Dockerfile, render.yaml
  freelancing-frontend/   # React 18 + Vite 6 frontend
  docker-compose.yml      # PostgreSQL 16 + backend local stack
  .github/workflows/ci.yml
  spec/                   # SPEC.md, TASKS.md
  docs/                   # EXPLAINER.md, TESTING.md, SYSTEM_DESIGN.md
```

## Environment Variables (placeholders only)
Copy `Freelancing_Service/.env.example` to `Freelancing_Service/.env` (never commit `.env` files):

- **Backend / Docker Compose:** `DB_URL` / `DATABASE_URL`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION_MS`, `CORS_ALLOWED_ORIGINS`, `BACKEND_PORT` (defaults to `8080`), `DB_HOST_PORT` (defaults to `5433`), `PORT` (`8080`), `JPA_DDL_AUTO`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_CURRENCY` (`INR`).
- **Frontend:** `VITE_API_URL` (e.g., `http://127.0.0.1:8082/api`).

## Running Locally

### 1. Backend + PostgreSQL (Docker Compose)
Run from the repo root:

```powershell
$env:BACKEND_PORT="8082"
docker compose --env-file Freelancing_Service/.env up -d --build
```

Verify health: `curl http://127.0.0.1:8082/actuator/health` -> `{"status":"UP"}`.

*(Or run backend directly without Docker backend container: `cd Freelancing_Service && ./mvnw spring-boot:run`.)*

### 2. Frontend (Vite Dev Server)

```powershell
cd freelancing-frontend
npm ci
$env:VITE_API_URL="http://127.0.0.1:8082/api"
npm run dev
```

Open `http://localhost:3000`. API docs are served at `http://127.0.0.1:8082/swagger-ui.html`.

## Running Tests & Builds

```powershell
# Backend (unit + integration; Docker required for Testcontainers PostgresIntegrationTest)
cd Freelancing_Service
./mvnw test

# Frontend production build
cd freelancing-frontend
npm run build
```

## Known Limitations
See [spec/SPEC.md Section 11](spec/SPEC.md#11-known-limitations--risks) for the full list. Highlights:
- Rotate the previously exposed Neon DB password in Neon Console + Render (older Git history still contains the sanitized `.env.example` values).
- Profile picture uploads use local disk (`/uploads/profiles/...`), which is ephemeral on Render — switch to object storage (S3/Cloudinary) for production.
- Email sending is not wired yet (tokens are stored in DB only).
- `FreelancersPage.js` and `PortfolioPage.js` still use mock data; JWT/refresh tokens are stored in `localStorage`.
- `AuthService.resetPassword()` enforces min 6 chars while `RegistrationRequest` enforces min 8; single-JVM STOMP broker does not fan out across multiple replicas.
