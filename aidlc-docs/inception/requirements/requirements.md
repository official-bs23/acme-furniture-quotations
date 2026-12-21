# Requirements

BMAD agent: Analyst

## Intent

Acme Furniture sends customers price offers (quotations). Today a salesperson marks a deal Won as soon as the customer sounds happy, many of those customers never buy, prices are changed after the customer has seen them, and large offers go out without the sales director knowing. The director wants three things: a deal is Won only when the customer accepts a quotation, the director approves the large ones, and the director sees what was really sold this month.

The project (CRM module, project-3, "Quotations") is a quotation tool with a REST API, a PostgreSQL database and a simple web screen for salespeople and the sales director, plus browser tests for that screen.

- **Request type:** new project (greenfield).
- **Scope:** system-wide: API, database, web screen and browser tests.
- **Complexity:** moderate to complex: a quotation status flow with an approval step, a 15-day expiry judged in Dhaka time, an all-or-nothing acceptance, and a full change history.
- **Users:** salespeople (own deals only) and the sales director (reads everything, approves large quotations, manages the price list, sees the monthly numbers). Customers do not sign in.

## Functional requirements

**FR-1 Record (ask 01)**
- FR-1.1 A deal has a customer, a salesperson (its owner), a title and an expected amount.
- FR-1.2 A customer has a name (English, Bangla, or both), a phone number and an optional email.
- FR-1.3 A price list holds products with a SKU, a name and a unit price; a product can be deactivated.
- FR-1.4 A quotation belongs to one deal and lists products from the price list with quantities; each line shows its line total and the quotation shows its total (sofa ৳ 60,000 × 1 and cushion ৳ 1,500 × 2 gives ৳ 63,000).
- FR-1.5 Totals are always computed by the server; a total sent by a client is ignored.

**FR-2 Check (ask 02)**
- FR-2.1 A quantity is a whole number of at least 1; anything else is refused with 422 naming the line's quantity field.
- FR-2.2 Each quotation line keeps the product name and unit price it was made with. A later change to the price list never changes an existing line (the sofa goes up to ৳ 65,000; Mr Hasan's quotation still says ৳ 60,000).
- FR-2.3 An inactive product cannot be added to a quotation.

**FR-3 Flow (ask 03)**
- FR-3.1 A quotation's status is one of Draft, Pending approval, Approved, Sent, Accepted, Rejected, Expired or Cancelled.
- FR-3.2 Only a Draft can be edited. Changing a quotation in any other status is refused with 409 `QUOTATION_LOCKED`.
- FR-3.3 Allowed moves: Draft to Sent (when no approval is needed), Draft to Pending approval, Pending approval to Approved or back to Draft (returned with a note), Approved to Sent, Sent to Accepted, Rejected or Expired, and any open status (Draft, Pending approval, Approved, Sent) to Cancelled. Every other move is refused with 409 `INVALID_TRANSITION`.
- FR-3.4 A new version can be made from any quotation of an open deal. It is a Draft copy of the source lines at the source prices, numbered one above the deal's highest version (version 2 with a smaller sofa for ৳ 48,000).
- FR-3.5 Sending a quotation moves its deal to the Proposal stage if the deal is in an earlier open stage.

**FR-4 Find (ask 04)**
- FR-4.1 Deals can be listed by stage and by customer, searched by title or customer name (English or Bangla), sorted and paged.
- FR-4.2 Every version of a deal's quotations can be listed with its version, total, status and validity date (Mr Hasan's deal shows version 1 Rejected and version 2 Sent).
- FR-4.3 Customers and products can be searched and paged.

**FR-5 Access (ask 05)**
- FR-5.1 A salesperson sees and works on only their own deals and their quotations. Another salesperson's deal answers 404.
- FR-5.2 The director can read every deal and quotation, approve or return quotations, manage the price list and see the monthly numbers.
- FR-5.3 A user calling an action their role does not allow gets 403; a request with no valid sign-in gets 401.
- FR-5.4 A quotation whose total is above ৳ 1,00,000 must be approved by the director before it can be sent. Sending it without approval is refused with 409 `APPROVAL_REQUIRED` (a ৳ 1,20,000 dining set waits for the director). A total of exactly ৳ 1,00,000 needs no approval.

**FR-6 Time (ask 06)**
- FR-6.1 A sent quotation is valid through the end of the 15th calendar day after the Dhaka date it was sent.
- FR-6.2 After that it becomes Expired and cannot be accepted: accepting answers 409 `QUOTATION_EXPIRED` (sent on 1 December, accepted on 17 December: refused).
- FR-6.3 Expiry is applied on any read or action after the last valid day and by a daily sweep at 00:05 Dhaka time.

**FR-7 Numbers (ask 07)**
- FR-7.1 The director sees, for a Dhaka calendar month (current month by default, or any past month): the number of deals won, their total, and how many quotations sent in the month and how many accepted in the month (December: 7 deals won, ৳ 4,20,000, 7 of 18 quotations accepted).
- FR-7.2 Salespeople cannot see the monthly numbers (403).

**FR-8 History (ask 08)**
- FR-8.1 Accepting a quotation, in one transaction: the quotation becomes Accepted, the deal becomes Won with that quotation's total and the time, every other open quotation of the deal becomes Cancelled, and every change is recorded. If any step fails, nothing changes.
- FR-8.2 Two acceptances on the same deal at the same time: exactly one succeeds; the other is refused with 409.
- FR-8.3 A deal is never set to Won by hand: such a request is refused with 422 `WON_ONLY_BY_ACCEPTANCE`.
- FR-8.4 A salesperson may mark their open deal Lost with a reason of 3 to 500 characters; its open quotations become Cancelled. A Won or Lost deal cannot change stage again (409 `DEAL_CLOSED`).
- FR-8.5 Every change to deals, quotations, quotation lines, customers and prices is kept with who made it, when, and the values before and after. The history cannot be edited or deleted.
- FR-8.6 Each deal has a history view showing its own and its quotations' changes, newest first.

**FR-9 Screens**
- FR-9.1 Sign in; deals list with filters; deal detail with quotation versions and history; quotation editor; director screens for approvals, monthly numbers and the price list.
- FR-9.2 The buttons shown depend on the quotation's status and the user's role.
- FR-9.3 Amounts are shown as ৳ with South Asian grouping (৳ 1,20,000); dates and times in Dhaka time.

## Non-functional requirements

- NFR-1 Errors use RFC 9457 problem+json with a stable `code`, a clear message and, for 422, every bad field named. No stack trace is ever returned.
- NFR-2 Lists that can grow are paged (`page`, `per_page` up to 100) and sortable.
- NFR-3 Times are stored in UTC and shown in Asia/Dhaka. Business dates (expiry, month boundaries) are judged in Asia/Dhaka through one clock service.
- NFR-4 Money is stored as whole poisha so sums are exact.
- NFR-5 Logs never hold passwords, tokens or personal data.
- NFR-6 Passwords are hashed with argon2id; every route is checked on the server.
- NFR-7 Text is UTF-8, NFC-normalised; Bangla names are saved, found by search and shown correctly.
- NFR-8 Tests: every business rule, acceptance criterion and edge case has a test named after it. API coverage at least 80%, web coverage at least 65%, browser tests for the main flows.
- NFR-9 Lint reports 0 errors and 0 warnings for code, CSS, HTML, Dockerfiles, YAML and the OpenAPI file; function complexity 15 or less; under 5% duplication.
- NFR-10 On a fresh clone with no `.env`: `make install && make test` pass with no Docker or database server, and `docker compose up` starts database, API and web in one command.
- NFR-11 No dependency with a known high or critical vulnerability; lock files committed.
- NFR-12 The screens are made for the job: real labels, one style, readable on a phone, usable with the keyboard.

## Constraints

- Stack: TypeScript, NestJS 11, Drizzle and PostgreSQL 17 (`api/`); React with Vite (`web/`); Playwright (`e2e/`).
- AI-DLC workflow with BMAD agents; planning documents before code; `audit.md` and `aidlc-state.md` kept current.
- Small typed commits by the learner; no AI co-author line; no course material or tool folders committed.
- OpenAPI file committed at `docs/api/openapi.yaml`.
- Company time zone: Asia/Dhaka (UTC+6). Wrong role 403; right role but not your record 404.
- The deadline (20 December 2026) has passed; the work is handed in late with real commit dates.

## Out of scope

Invoices, payments, delivery, stock, discounts and taxes. Also not built: a customer portal (customers do not sign in), email sending of quotations, PDF export.

## Open questions and answers

All 24 clarifying questions in `requirement-verification-questions.md` were answered by the learner on 2026-12-21 (all recommended options confirmed). Summary:

| # | Topic | Answer |
|---|---|---|
| 1 | Deal stages | New, Qualified, Proposal, then Won (only by acceptance) or Lost (with a reason); Won and Lost are final |
| 2 | Quotation statuses | Draft, Pending approval, Approved, Sent, Accepted, Rejected, Expired, Cancelled; only Draft editable |
| 3 | Approval | Total strictly above ৳ 1,00,000; tied to that version; director approves or returns with a note |
| 4 | Validity | Through the 15th calendar day after the Dhaka send date |
| 5 | Expiry | On read or action, plus a daily sweep at 00:05 Dhaka |
| 6 | New version | Draft copy at the previous version's prices; added products at today's price |
| 7 | Several live quotations | Allowed; on acceptance the others still open are cancelled |
| 8 | Who records the answer | The deal's salesperson |
| 9 | Acceptance | One transaction with a deal lock; all or nothing |
| 10 | Lost | Salesperson, reason 3 to 500 characters, open quotations cancelled |
| 11 | Monthly numbers | Dhaka calendar month; won count and total; accepted in month of sent in month |
| 12 | Price list | Director manages it; changes kept in history |
| 13 | Visibility | Salesperson own deals (others 404); director reads all; wrong role 403 |
| 14 | Customers | Shared; salespeople create, both roles read |
| 15 | Money | Poisha in storage, decimal string in the API, ৳ with lakh grouping on screen |
| 16 | History | Append-only audit table, same transaction, database refuses edits |
| 17 | Bangla | Names in Bangla stored NFC, searchable |
| 18 | Stack | NestJS 11, Drizzle, PostgreSQL 17; React with Vite; Playwright |
| 19 | Sign-in | Email and password, argon2id, JWT access and rotating refresh token |
| 20 | Tests | Fresh clone, no `.env`, no Docker: PGlite, coverage, Playwright starting the app |
| 21 | One command | `docker compose up` with defaults and health checks |
| 22 | Security extension | Enabled; cloud-infrastructure rules N/A |
| 23 | Resiliency extension | Not enabled |
| 24 | Property-based testing | Partial: pure functions and serialization round-trips |
