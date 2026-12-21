# Code summary: acme-quotations

BMAD agent: Dev

Code generation for the single unit `acme-quotations`, following `aidlc-docs/construction/plans/acme-quotations-code-generation-plan.md`. Application code is in `api/`, `web/` and `e2e/`; nothing in this folder is code.

## What was built

| Area | Files | Stories |
|---|---|---|
| Root | `Makefile` (install, test, lint), `.env.example`, `docker-compose.yml`, `.yamllint.yml`, `README.md`, `SUBMISSION.md` | all |
| API tooling | `api/package.json`, `tsconfig*.json`, `eslint.config.mjs` (complexity 15, 0 warnings), `.prettierrc`, `.jscpd.json`, `jest.config.js` (unit and API projects, 80% thresholds) | all |
| Common | `api/src/common/` (clock, Dhaka dates and month range, money in poisha, errors and problem+json filter, validation pipe with field paths, paging, NFC text, redacted logging) | P3, F1, G1 |
| Database | `api/src/database/schema.ts` (8 tables, CHECK constraints, indexes), `api/drizzle/0000_init.sql`, `0001_audit_append_only.sql` (trigger), `database.ts` (PostgreSQL or PGlite), `migrate.ts`, `seed.ts` | all |
| Auth | `api/src/auth/` (login, refresh rotation with family revoke, logout, me, argon2id, JWT guard, role guard, sign-in rate limit) | P1, E1 |
| History | `api/src/audit/` (append-only events written in the same transaction, deal history newest first) | H3 |
| Customers and price list | `api/src/customers/`, `api/src/products/` (Bangla search, price-change history) | A1, P2 |
| Deals | `api/src/deals/` (owner scoping with 404, filters and search, stage rules, Lost with reason) | A2, D1, E1, H2 |
| Quotations | `api/src/quotations/` (pure rules for pricing, approval threshold, status moves, validity and versions; service with deal row lock; lazy expiry and 00:05 Dhaka sweep; atomic acceptance) | A3, B1, B2, C1 to C4, D2, E2, F1, H1 |
| Approvals and numbers | `api/src/approvals/`, `api/src/reports/` | E2, G1 |
| API docs | `api/src/openapi/` (one decorator gives every operation request, success and error examples), `docs/api/openapi.yaml` | P3 |
| Screens | `web/src/` (sign in, deals, deal detail with versions and history, quotation editor, approvals, monthly numbers, price list; API client with token refresh) | P4 |
| Browser tests | `e2e/playwright.config.ts` (starts the API on PGlite with demo data and a fixed clock, and the built screens), `e2e/tests/` | P4 |
| Deployment | `api/Dockerfile`, `web/Dockerfile` (multi-stage, non-root, health checks), `web/nginx.conf`, `.dockerignore` per part | all |

## Tests

- API: 88 tests in 11 suites. 4 unit suites (with fast-check property tests for money round-trips, 15-day validity, Dhaka month ranges and totals) and 7 API suites on a real PostgreSQL engine (PGlite) with the real migrations. Coverage: 96% lines, 87% branches, 92% functions, 95% statements (threshold 80%).
- Screens: 18 Vitest and Testing Library tests. Coverage: 99% lines, 92% branches (threshold 65%).
- Browser: 5 Playwright tests for the main flows and keyboard access.
- Every one of the 71 acceptance criteria in `stories.md` has a test with exactly its name.

## Decisions made while coding

- The health check (`GET /api/v1/health`) is left out of the OpenAPI document: it is for container health checks only.
- Accepting a quotation that has already expired answers 409 `QUOTATION_EXPIRED` (not `INVALID_TRANSITION`), so the reason is clear.
- The screens call `/api` on their own origin: nginx forwards it in Docker and Vite forwards it in development and browser tests, so CORS is not needed for the screens.
