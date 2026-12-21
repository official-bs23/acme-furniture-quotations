# Software Requirements Specification (SRS)

BMAD agent: Architect

## Purpose and scope

This SRS specifies the Acme Furniture quotation tool (CRM module, project-3, "Quotations"): a REST API with a PostgreSQL database, a simple web screen, and browser tests. It refines `requirements.md`, the BRD and the PRD into testable software requirements and records every choice the brief leaves open, with its reason. Invoices, payments, delivery, stock, discounts and taxes are out of scope.

## System overview

The repository holds three parts:

| Part | Folder | Stack | Role |
|---|---|---|---|
| API | `api/` | TypeScript, NestJS 11, Drizzle ORM, PostgreSQL 17 | REST API `/api/v1`, business rules, scheduler for expiry |
| Web | `web/` | TypeScript, React, Vite | Screens for salespeople and the director; served by nginx in Docker |
| Browser tests | `e2e/` | Playwright | Main flows in a real browser; starts the API and web itself |

| API module | Responsibility |
|---|---|
| auth | Sign-in, tokens, password hashing, role guard |
| customers | Customers with English and Bangla names, search |
| products | Price list, price changes |
| deals | Deals, stages, Lost, list and filters, ownership checks |
| quotations | Lines, totals, status flow, versions, send, accept, reject |
| approvals | Director queue, approve, return |
| reports | Monthly numbers |
| audit | Append-only change history, deal history view |
| common | Clock (Asia/Dhaka), money (poisha), errors, validation, paging, logging |

## Functional requirements

| ID | Requirement | Refines |
|---|---|---|
| SRS-F01 | `POST /deals` creates a deal for an existing customer with `title` and `expected_amount`; the salesperson is the signed-in user; stage starts at `new`. | FR-1.1 |
| SRS-F02 | `POST /quotations` lines: `[{ product_id, quantity }]`. The server copies `product_name` and `unit_price_poisha` from the price list, computes `line_total_poisha = unit_price_poisha × quantity` and `total_poisha` as their sum. | FR-1.4, FR-1.5, FR-2.2 |
| SRS-F03 | `quantity` must be an integer from 1 to 9,999; otherwise 422 with `errors[].field = "lines[i].quantity"`. A product that is inactive or unknown answers 422 `PRODUCT_INACTIVE` / `PRODUCT_NOT_FOUND` naming the line. | FR-2.1, FR-2.3 |
| SRS-F04 | `PATCH /products/{id}` changing `unit_price` never updates `quotation_lines`. | FR-2.2 |
| SRS-F05 | A pure function `nextStatus(status, action, context)` decides every status change and returns a stable error code for refused moves (`INVALID_TRANSITION`, `APPROVAL_REQUIRED`, `QUOTATION_EXPIRED`). | FR-3.1, FR-3.3 |
| SRS-F06 | `PUT /quotations/{id}/lines` works only in `draft`; otherwise 409 `QUOTATION_LOCKED`. | FR-3.2 |
| SRS-F07 | `POST /quotations/{id}/revise` creates a `draft` with `version = max(version) + 1` for the deal, copying lines with their snapshot prices and `revised_from_id`. Not allowed on a Won or Lost deal (409 `DEAL_CLOSED`). | FR-3.4 |
| SRS-F08 | `POST /quotations/{id}/send` sets `sent_at` and `valid_until`, and moves the deal to `proposal` if it is `new` or `qualified`. | FR-3.5, FR-6.1 |
| SRS-F09 | `GET /deals` supports `stage`, `customer_id`, `salesperson_id` (director only), `q` (title or customer name, English or Bangla), `sort` (`created_at`, `expected_amount`, `title`, with `-` for descending), `page`, `per_page`. | FR-4.1 |
| SRS-F10 | `GET /deals/{id}/quotations` returns every version, newest first, with `version`, `status`, `total`, `valid_until`. | FR-4.2 |
| SRS-F11 | Object check: a salesperson's request for a deal, quotation or history of another salesperson answers 404 `NOT_FOUND`; lists never include them. | FR-5.1 |
| SRS-F12 | Function check: role guard per route; a wrong role answers 403 `FORBIDDEN`; no or bad token answers 401. | FR-5.2, FR-5.3 |
| SRS-F13 | `needs_approval = total_poisha > 10,000,000` (৳ 1,00,000). `POST /quotations/{id}/submit` moves such a draft to `pending_approval`; `send` on a draft that needs approval answers 409 `APPROVAL_REQUIRED`. `POST /quotations/{id}/approve` (director) sets `approved`, `approved_by`, `approved_at`; `POST /quotations/{id}/return` (director, `note` required) moves it back to `draft`. | FR-5.4 |
| SRS-F14 | `valid_until = DhakaDate(sent_at) + 15 days`. A quotation is expired when the current Dhaka date is after `valid_until`. | FR-6.1 |
| SRS-F15 | Any read or action on a `sent` quotation past `valid_until` first sets it `expired` (audited with actor `system`) in the same transaction; `accept` then answers 409 `QUOTATION_EXPIRED`. A scheduled job at 00:05 Asia/Dhaka expires all overdue `sent` quotations. | FR-6.2, FR-6.3 |
| SRS-F16 | `GET /reports/monthly?month=YYYY-MM` (director; default current Dhaka month) returns `{ month, deals_won, won_total, quotations_sent, quotations_accepted }` using Dhaka month boundaries. | FR-7.1, FR-7.2 |
| SRS-F17 | `POST /quotations/{id}/accept` runs in one transaction: `SELECT … FOR UPDATE` on the deal; checks ownership, deal open, quotation `sent` and not expired; sets quotation `accepted`; sets deal `won`, `won_quotation_id`, `won_amount_poisha`, `won_at`; sets other open quotations `cancelled`; writes audit events. Any error rolls back all of it. | FR-8.1, FR-8.2 |
| SRS-F18 | `PATCH /deals/{id}` with `stage: "won"` answers 422 `WON_ONLY_BY_ACCEPTANCE`; `stage` accepts only `new`, `qualified`, `proposal`. | FR-8.3 |
| SRS-F19 | `POST /deals/{id}/lose` with `reason` (3 to 500 characters) sets `lost`, `lost_reason`, `lost_at` and cancels open quotations; on a closed deal answers 409 `DEAL_CLOSED`. | FR-8.4 |
| SRS-F20 | `audit_events` rows are written in the same transaction as each change. A database trigger raises an error on UPDATE or DELETE of `audit_events`. `GET /deals/{id}/history` lists the deal's and its quotations' events, newest first, paged. | FR-8.5, FR-8.6 |
| SRS-F21 | `POST /quotations/{id}/reject` (optional `reason`) sets `rejected`. | FR-3.3 |
| SRS-F22 | Web screens: sign in, deals list, deal detail (versions and history), quotation editor, approvals, monthly numbers, price list. | FR-9.1 to FR-9.3 |

## Non-functional requirements

| ID | Requirement | Refines |
|---|---|---|
| SRS-N01 | Error body: RFC 9457 `application/problem+json` `{ type, title, status, code, message, errors[], request_id }`. | NFR-1 |
| SRS-N02 | Status codes: 200, 201, 204; 401 unauthenticated; 403 wrong role; 404 not found or not yours; 409 business conflict; 422 validation. No stack trace, path or version is ever returned. | NFR-1 |
| SRS-N03 | Lists: `page` (default 1), `per_page` (default 20, max 100); body `{ data, meta: { page, per_page, total, total_pages } }`. | NFR-2 |
| SRS-N04 | `timestamptz` in UTC; `valid_until` as `date`; business dates from one injectable `Clock` in Asia/Dhaka, so tests can fix "now". | NFR-3 |
| SRS-N05 | Money: `bigint` poisha in the database and code; JSON amounts as decimal strings (`"63000.00"`) with `currency: "BDT"`; screens use `Intl.NumberFormat('en-IN')` for ৳ 1,20,000. | NFR-4 |
| SRS-N06 | pino JSON logs with request id; `password`, `token`, `authorization`, `email`, `phone` and names redacted. | NFR-5 |
| SRS-N07 | Text NFC-normalised on save; search is case-insensitive over English and Bangla name fields. | NFR-7 |
| SRS-N08 | Coverage: API ≥ 80% lines and branches; web ≥ 65%; Playwright tests in `e2e/`. Tests are named after their case. API tests run on PGlite with no Docker. | NFR-8 |
| SRS-N09 | ESLint `--max-warnings 0`, complexity ≤ 15, no disabled rules; stylelint; html-validate; hadolint; yamllint; Redocly lint; jscpd < 5%; TypeScript strict. | NFR-9 |
| SRS-N10 | `make install` installs all parts and the Playwright browser; `make test` runs all tests with coverage; `docker compose up` starts db, api and web with health checks, migrations and seed data, with defaults for every setting. | NFR-10 |
| SRS-N11 | `npm audit --audit-level=high` clean in each part; lock files committed. | NFR-11 |
| SRS-N12 | Screens: labelled inputs, visible focus, keyboard reachable actions, usable at 375 px width, one stylesheet design. | NFR-12 |

## Interfaces

**REST API `/api/v1`** (bearer token unless marked public):

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login` (public), `POST /auth/refresh` (public), `POST /auth/logout`, `GET /auth/me` |
| Customers | `GET /customers`, `POST /customers`, `GET /customers/{id}`, `PATCH /customers/{id}` |
| Products | `GET /products`, `POST /products`, `PATCH /products/{id}` |
| Deals | `GET /deals`, `POST /deals`, `GET /deals/{id}`, `PATCH /deals/{id}`, `POST /deals/{id}/lose`, `GET /deals/{id}/history`, `GET /deals/{id}/quotations`, `POST /deals/{id}/quotations` |
| Quotations | `GET /quotations/{id}`, `PUT /quotations/{id}/lines`, `POST /quotations/{id}/submit`, `POST /quotations/{id}/send`, `POST /quotations/{id}/revise`, `POST /quotations/{id}/accept`, `POST /quotations/{id}/reject` |
| Approvals | `GET /approvals`, `POST /quotations/{id}/approve`, `POST /quotations/{id}/return` |
| Reports | `GET /reports/monthly` |
| Health | `GET /health` (public) |

**Documentation:** Swagger UI at `/api/docs`; OpenAPI at `docs/api/openapi.yaml` (servers set; public operations marked `security: []`).

**Web:** served at `http://localhost:8080` by nginx, which forwards `/api/` to the API.

## Data requirements

All tables use UUID v7 `id`, `created_at`, `updated_at` (`timestamptz`, UTC). The ERD is in `aidlc-docs/inception/application-design/data-model.md`.

| Table | Key data |
|---|---|
| users | email (unique), password_hash, full_name, role (`salesperson`, `sales_director`), is_active |
| refresh_tokens | user_id, token_hash, expires_at, revoked_at |
| customers | name, name_bn, phone, email, created_by |
| products | sku (unique), name, name_bn, unit_price_poisha (> 0), is_active |
| deals | customer_id, salesperson_id, title, expected_amount_poisha, stage, lost_reason, lost_at, won_quotation_id, won_amount_poisha, won_at |
| quotations | deal_id, version (unique with deal_id), status, total_poisha, needs_approval, approved_by, approved_at, return_note, sent_at, valid_until, accepted_at, rejected_at, rejection_reason, cancelled_at, revised_from_id |
| quotation_lines | quotation_id, position, product_id, product_name, unit_price_poisha, quantity (CHECK ≥ 1), line_total_poisha |
| audit_events | entity_type, entity_id, deal_id, action, before (jsonb), after (jsonb), actor_id (null for system), occurred_at |

Seed data is invented: one director, three salespeople, eight customers (some with Bangla names), twelve products, deals in every stage and quotations in every status, including a large one awaiting approval and one close to expiry. Seed dates are relative to the day the seed runs.

## Security and access control

| Capability | salesperson | sales_director |
|---|---|---|
| Customers: list, view, create, edit | yes | read |
| Products: list | yes | yes |
| Products: create, change price, deactivate | 403 | yes |
| Deals and quotations: create, edit, send, revise, accept, reject, lose | own deals (others 404) | 403 (read all) |
| Approve or return a quotation | 403 | yes |
| Deal history | own deals | all |
| Monthly numbers | 403 | yes |

- Deny by default: every route needs a valid token unless marked public.
- Role check gives 403; ownership check gives 404.
- Passwords: argon2id; minimum 8 characters.
- Tokens: access token 15 minutes; refresh token 7 days, stored hashed, rotated on use, revoked on logout and on reuse.
- Sign-in rate limited (5 attempts per minute per IP and email).
- Security headers (helmet); CORS limited to configured origins.
- Secrets only in environment variables; `.env.example` holds placeholders; Docker Compose uses safe local defaults; no connection string with a user and password is committed.
- Security baseline extension: application rules SECURITY-03, 04, 05, 08, 09, 10, 11, 12, 13 and 15 apply. SECURITY-01, 02, 06, 07 and 14 cover cloud infrastructure and are N/A for a local docker compose deployment. MFA is N/A because there are no administrative accounts.

## Decisions ("You decide"): choice and reason

| ID | Question | Choice | Reason |
|---|---|---|---|
| D1 | Deal stages | New, Qualified, Proposal, then Won or Lost; Won only by acceptance; Won and Lost final. | A common sales pipeline that the director can filter; matches "never Won by hand". |
| D2 | Quotation statuses | Draft, Pending approval, Approved, Sent, Accepted, Rejected, Expired, Cancelled; only Draft editable. | The brief's five statuses, plus the approval step it asks for and the Cancelled status acceptance needs. |
| D3 | Approval threshold | Strictly above ৳ 1,00,000; tied to the exact version; director approves or returns with a note. | "Above" in the brief; any change is a new draft, so an approval can never cover a different offer. |
| D4 | 15 days | Valid through the 15th calendar day after the Dhaka send date. | Matches the brief's example (sent 1 December, refused 17 December) and how offers are dated in practice. |
| D5 | When expiry happens | On any read or action after the last day, plus a daily sweep at 00:05 Dhaka. | The status is never stale, even if the job did not run. |
| D6 | New version content | Copy at the previous version's prices; new products at today's price. | The customer has already seen those prices (the brief's complaint about changed prices). |
| D7 | Several live quotations | Allowed; on acceptance the open ones are cancelled; Rejected and Expired keep their status. | Keeps the history true and matches the brief's acceptance example. |
| D8 | Who records the customer's answer | The deal's salesperson. | Customers do not sign in; a portal is not in scope. |
| D9 | Monthly numbers | Dhaka calendar month: deals won and their total; quotations accepted in the month of those sent in the month. | Matches "7 deals won, ৳ 4,20,000, 7 of 18 quotations accepted". |
| D10 | Lost | Salesperson, reason 3 to 500 characters, open quotations cancelled; final. | "Lost with a reason is allowed"; no open offer is left on a closed deal. |
| D11 | Price list | Director manages it; every change in the history. | Stops prices being changed casually. |
| D12 | Money | Whole poisha in storage and code; decimal string in the API; ৳ with lakh grouping on screen. | Exact sums; matches the brief's ৳ 1,20,000 style. |
| D13 | Customers | Shared reference data; deals private to their salesperson. | A customer may deal with different salespeople over time. |
| D14 | Director and deals | Reads all deals; does not edit them. | Keeps one owner per deal; the director's job is approval and oversight. |
| D15 | Bangla | Names may be Bangla; NFC on save; search across both. | Course common rule; no CRM-specific rules were given. |

## Database choice and reason

**PostgreSQL 17.** Acceptance needs a row lock (`SELECT … FOR UPDATE`) and a real transaction so that winning the deal and cancelling the other quotations happen together or not at all. CHECK constraints enforce quantity ≥ 1 and positive prices in the database as well as the code. A trigger keeps the audit table append-only. `bigint` gives exact money, and Unicode collation handles Bangla names. For tests the same SQL runs on PGlite (PostgreSQL compiled to WebAssembly, in-process), so `make test` needs no database server or Docker on the checker's machine.
