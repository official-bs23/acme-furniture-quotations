# Code Generation Plan: acme-quotations

This plan is the single source of truth for Code Generation. Application code goes in the part folders `api/`, `web/` and `e2e/`, plus `docs/api/` and root build files; never in `aidlc-docs/`.

## Unit context

- **Stories implemented:** all 22 stories (A1 to A3, B1 to B2, C1 to C4, D1 to D2, E1 to E2, F1, G1, H1 to H3, P1 to P4) and their 71 acceptance criteria.
- **Parts:** `api/` (NestJS), `web/` (React), `e2e/` (Playwright).
- **Dependencies:** PostgreSQL 17 (PGlite in tests). No other services.
- **Interfaces:** REST `/api/v1`, Swagger `/api/docs`, OpenAPI `docs/api/openapi.yaml`, web on port 8080.
- **Entities owned:** all 8 tables in `data-model.md`.
- **Stack:** Node 22; api: NestJS 11, TypeScript strict, Drizzle ORM and drizzle-kit, `pg` and `@electric-sql/pglite`, argon2, pino, Jest, Supertest, fast-check; web: React, React Router, Vite, Vitest, Testing Library; e2e: Playwright (Chromium).
- **Conventions:** kebab-case files; camelCase code; snake_case JSON and database; problem+json errors; money in poisha; test names as plain sentences matching the acceptance criteria; commit messages typed (feat, fix, refactor, docs, test, chore), authored by the learner, with no AI co-author.

## Steps

- [ ] Step 1: Root and api structure: root `Makefile` (install, test, lint), `.env.example`, api `package.json` and lock file, strict `tsconfig`, ESLint (max warnings 0, complexity 15), Prettier, Jest with 80% thresholds and unit and API projects, jscpd, config validation with defaults
- [x] Step 2: Common building blocks: `Clock` (Dhaka date and month range), money helpers, problem+json filter, validation pipe, paging, request id, redacted logging, NFC helper; unit and property-based tests (PBT-02 round-trip for money, PBT-03 invariants for dates)
- [x] Step 3: Database: Drizzle schema for 8 tables with CHECK constraints and indexes, audit append-only trigger, first migration, PostgreSQL and PGlite connection, transaction helper
- [x] Step 4: Auth: login, refresh rotation with family revoke, logout, me; argon2id; JWT and role guards; caller context; sign-in rate limit (P1)
- [x] Step 5: Audit service and history view (H3)
- [x] Step 6: Customers and products with Bangla search and price-change audit (A1, P2)
- [x] Step 7: Pure quotation and deal rules: pricing, approval threshold, status flow, validity, versions, stage changes, month range; unit and property-based tests at ৳ 1,00,000 and Dhaka midnight (A3, B1, C1, E2, F1, H2, G1)
- [x] Step 8: Deals: create, edit, Lost, list with filters and search, owner scoping (A2, D1, E1, H2)
- [x] Step 9: Quotations: create, lines with snapshots, submit, send, revise, reject, list versions, lazy expiry and daily sweep (A3, B1, B2, C1 to C4, D2, F1)
- [x] Step 10: Approvals: queue, approve, return with note (E2)
- [x] Step 11: Atomic acceptance with deal row lock, rollback and concurrency tests (H1)
- [x] Step 12: Monthly numbers (G1)
- [x] Step 13: API tests: every endpoint with good and bad input; every acceptance criterion by its test name; 403 and 404 checks on every resource; errors and log redaction (all stories, P3)
- [x] Step 14: Seed data: 1 director, 3 salespeople, 8 customers (some Bangla names), 12 products, deals in every stage, quotations in every status (one large awaiting approval, one close to expiry), dates relative to the seed day; all invented
- [x] Step 15: OpenAPI: decorators with examples, Swagger UI, export to `docs/api/openapi.yaml` with servers and `security: []` on public operations, sync test, Redocly lint clean
- [ ] Step 16: Web: Vite React TypeScript app, ESLint, stylelint, html-validate, Vitest with 65% thresholds; API client, auth context, routing, shared components (P4)
- [ ] Step 17: Web pages: sign in, deals, deal detail with versions and history, quotation editor, approvals, monthly numbers, price list; tests per page (P4)
- [ ] Step 18: Browser tests: Playwright config whose webServer starts the API on PGlite with seed data and a fixed clock and the built web app; four main flows (P4)
- [ ] Step 19: Deployment: multi-stage non-root `Dockerfile` and `.dockerignore` in `api/` and `web/` (hadolint clean), `docker-compose.yml` (db, api, web) with health checks and defaults so no `.env` is needed, yamllint clean
- [ ] Step 20: Documentation: `README.md` (Setup, Usage, Test with exact commands, 150+ words), `SUBMISSION.md` with parts, code summary in `aidlc-docs/construction/acme-quotations/code/code-summary.md`
- [ ] Step 21: Quality pass on a fresh clone with no `.env`: `make install && make test && make lint`; coverage API 80%+ and web 65%+; duplication under 5%; `npm audit` clean in each part; secret scan of the full history
