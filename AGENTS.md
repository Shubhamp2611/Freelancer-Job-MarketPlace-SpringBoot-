# AGENTS.md — Instructions for the AI agent

Project: **Freelancer Job Marketplace** — full-stack monorepo with a **Spring Boot 3.5.16 (Java 17)** backend (`Freelancing_Service/`) and a **React 18 + Vite 6** frontend (`freelancing-frontend/`).
Before writing ANY code, read `spec/SPEC.md` and `spec/TASKS.md` completely.

## Ground rules
1. **`spec/SPEC.md` is the single source of truth.** Do not add unrequested features, libraries, dependencies, or files that the spec does not list. Ask before adding any new Maven or npm dependency. If something is unclear, pick the simplest option that matches the spec and record it under "Decisions" in `docs/EXPLAINER.md`.
2. **Work through `spec/TASKS.md` strictly in order, one task at a time.** Check `[x]` only after the task's `"Done when:"` check actually passes. Commit after each task: `feat(T-101): <short description>`.
3. **Stop at every `REVIEW GATE`** and wait for human approval. Summarize what was built and how to verify it (under 15 lines).
4. **Update `docs/EXPLAINER.md` after every task** for each file you created or changed, using the per-file template (`Purpose`, `Key parts`, `Connects to`, `Why it is written this way`, `Check yourself`).
5. **Run it before saying it works.** Execute `./mvnw test` (in `Freelancing_Service/`), `npm run build` (in `freelancing-frontend/`), or the relevant verification command. Never fabricate test results, coverage, or logs.
6. **Security & repository hygiene:**
   - Two separate Git repos exist: the monorepo root (`Freelancer-Job-MarketPlace-SpringBoot-`) and the nested `freelancing-frontend/` (`Freelancer-Job-MarketPlace-Frontend`). Commit backend/spec/docs changes in the root repo and frontend changes in `freelancing-frontend/` without staging `.env*` files.
   - Never read, edit, print, or commit `.env` files or secrets. Only commit placeholder `.env.example` files.
   - Never scan `target/`, `build/`, `node_modules/`, `.git/`, `.venv/`, or lockfiles.
   - Use parameterized JPA/JPQL queries only — no string-built SQL.
   - Never return password hashes or internal stack traces in API responses.
   - Flag risks or mistakes you notice even if not asked.

## Code style & architecture
- **Backend (`Freelancing_Service/`):** Spring Boot `3.5.16`, Java `17`, package-by-feature under `com.marketplace.*`, Flyway SQL migrations (`src/main/resources/db/migration/`), PostgreSQL (H2/Testcontainers in tests). Thin controllers -> `@Service` business logic -> Spring Data JPA repositories. DTOs with `@Valid` for request/response bodies. All errors go through `GlobalExceptionHandler`. Use `BigDecimal` for all monetary calculations.
- **Frontend (`freelancing-frontend/`):** React `18.2.0`, Vite `6.0.11`, React Router `6`, Axios (`src/api/axiosConfig.js` with Bearer auth + `401` refresh-token retry), Redux Toolkit, TanStack React Query, `@stomp/stompjs`. Reuse existing components and API modules.
- Make minimal, targeted changes. Keep functions small and readable; comment only the *why*.

## Human-in-the-loop rhythm
Phase -> `REVIEW GATE` -> human reads `docs/EXPLAINER.md`, tests manually -> approves -> next phase.
