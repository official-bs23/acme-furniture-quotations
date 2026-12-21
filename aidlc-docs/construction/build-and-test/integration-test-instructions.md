# Integration test instructions

BMAD agent: Dev

## API tests (HTTP through the whole app)

```bash
cd api && npm run test:api
```

Each suite starts the full NestJS app on PGlite (PostgreSQL compiled to WebAssembly) with the real migrations, including the append-only trigger, and a fixed clock. Requests go through supertest with real tokens.

- Epics A and B: customers, deals, quotation totals, bad quantities, inactive products, kept prices
- Epics C and D: sending, locking, versions, rejection, filters, Bangla search, paging
- Epic E: 404 for another salesperson's deal on every route, 401, approval at the threshold, the director's queue, 403 for the wrong role
- Epics F and G: validity on Dhaka dates, lazy expiry, daily sweep, monthly numbers on Dhaka month boundaries
- Epic H: atomic acceptance, rollback when a step fails, two simultaneous acceptances, Lost, history and the database refusing changes to history
- Platform: sign-in, refresh rotation and reuse, rate limit, problem+json errors, log redaction, OpenAPI file in step with the code, demo data

Every acceptance criterion in `aidlc-docs/inception/user-stories/stories.md` has a test with exactly its name.

## Browser tests (screens and API together)

```bash
cd e2e && npm test
```

Playwright starts the API on PGlite with demo data and a fixed clock (15 December 2026, 10:00 Dhaka) and the built screens, then runs five flows: create and send, approval of a large quotation, acceptance making the deal Won, the director's monthly numbers, and keyboard access.

## Against a real PostgreSQL

`docker compose up --build`, then sign in on http://localhost:8080 with the demo users in the README. The container start command (migrate, seed, start) was also run against a local PostgreSQL 16 server: health, sign-in, monthly numbers and the approvals queue answered as expected, and the database refused an UPDATE on `audit_events`.
