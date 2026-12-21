# Application design

BMAD agent: Architect

Consolidated view of the application design for the Acme Furniture quotation tool (project-3). Sections below are copied from the individual design documents in this folder.


## Architecture


The system has three parts. Salespeople and the sales director use the **web app** (React) in a browser. The web app calls the **API** (NestJS) under `/api/v1`. The API keeps all data in **PostgreSQL**. A daily job inside the API expires quotations that are past their last valid day. **Playwright browser tests** drive the web app the way a user does.

```mermaid
flowchart LR
    User["Browser: salesperson or sales director"]

    subgraph WEB["web (React, served by nginx)"]
        direction TB
        Pages["Pages: sign in, deals, deal detail, quotation editor, approvals, monthly numbers, price list"]
        Client["Typed API client"]
    end

    subgraph API["api (NestJS)"]
        direction TB
        Guard["JWT guard, role guard, caller context"]
        Auth["Auth"]
        Cat["Customers and products"]
        Deals["Deals"]
        Quotes["Quotations and approvals"]
        Reports["Reports"]
        Audit["Audit history"]
        Sweep["Expiry sweep, 00:05 Asia/Dhaka"]
        Common["Common: clock, money, errors, paging, logging"]
    end

    DB[("PostgreSQL")]
    E2E["Playwright browser tests"]

    User -->|"HTTPS"| Pages
    E2E -->|"drives a real browser"| Pages
    Pages --> Client
    Client -->|"JSON over HTTP, bearer token, /api/v1"| Guard
    Guard --> Auth
    Guard --> Cat
    Guard --> Deals
    Guard --> Quotes
    Guard --> Reports
    Deals --> Audit
    Quotes --> Audit
    Cat --> Audit
    Sweep --> Quotes
    Auth -->|"SQL"| DB
    Cat -->|"SQL"| DB
    Deals -->|"SQL, owner-scoped"| DB
    Quotes -->|"SQL, owner-scoped, row lock on accept"| DB
    Reports -->|"SQL, Dhaka month range"| DB
    Audit -->|"SQL, append-only"| DB
    Quotes --> Common
    Deals --> Common
```

Text alternative: the user's browser loads the web app pages, which call the API through one typed client with a bearer token. Every request passes the JWT guard and role guard, which build the caller context, before reaching the auth, customers and products, deals, quotations and approvals, or reports modules. Deals, quotations and catalogue changes write to the audit history. The expiry sweep calls the quotations module once a day. All modules use PostgreSQL; deal and quotation queries are scoped to the owner for salespeople, and acceptance takes a row lock. Playwright tests drive the web app in a real browser.

### How the parts talk

| From | To | How |
|---|---|---|
| Browser | Web app | HTTPS; static files served by nginx (Docker) or Vite preview (tests) |
| Web app | API | JSON over HTTP at `/api/v1`; bearer access token; refresh on 401; nginx or the Vite proxy forwards `/api/` |
| Controllers | Services | In-process calls with the caller's context (user id, role) |
| Services | PostgreSQL | Drizzle ORM; owner-scoped queries for salespeople; transactions for every change and its audit event |
| Quotation service | Deal row | `SELECT ... FOR UPDATE` during acceptance so two acceptances cannot both win |
| Expiry sweep | Quotation service | In-process call at 00:05 Asia/Dhaka |
| Playwright | Web app and API | `webServer` starts the API (PGlite, seeded, fixed clock) and the built web app |

### Deployment

`docker compose up` starts three containers with no `.env` needed (every setting has a default):

| Service | Image | Port | Notes |
|---|---|---|---|
| db | postgres:17-alpine | internal | Health check `pg_isready` |
| api | built from `api/Dockerfile` | 3000 | Waits for a healthy db; runs migrations and seed data, then serves; health check `GET /api/v1/health` |
| web | built from `web/Dockerfile` (nginx) | 8080 | Waits for a healthy api; forwards `/api/` to the api |

Tests do not need Docker: API tests and browser tests run PostgreSQL in-process with PGlite.

## Components


### API (`api/src/`)

Each component is a NestJS module. Pure business rules live in `*.rules.ts` files with no framework or database imports, so they are unit-tested on their own.

| Component | Purpose | Responsibilities | Interfaces |
|---|---|---|---|
| common | Shared building blocks | `Clock` (now, Dhaka date, Dhaka month range), money helpers (poisha to decimal string), problem+json error filter, validation pipe (422 naming fields), paging, request id, redacted logging, NFC text helper | Injectable services; global filter, pipe and interceptor |
| database | Data access foundation | Drizzle schema, migrations, seed, connection (PostgreSQL, or PGlite in tests), transaction helper | `DatabaseService` |
| auth | Sign-in and access control | Login, refresh rotation, logout, `me`; argon2id hashing; JWT guard; role guard; caller context; sign-in rate limit | `/api/v1/auth/*`; `JwtAuthGuard`, `RolesGuard`, `@Roles()`, `@CurrentUser()` |
| customers | Customers | Create, edit, get, list and search in English and Bangla | `/api/v1/customers` |
| products | Price list | Create, change price, deactivate, list and search; audit price changes | `/api/v1/products` |
| deals | Deals | Create, edit open stage and amount, refuse Won by hand, Lost with reason, list with filters, owner scoping, history view | `/api/v1/deals`; `DealsService.findOwned()` |
| quotations | Quotations | Create, replace lines, totals with price snapshots, status flow, send, revise, accept (atomic), reject, lazy expiry, daily sweep | `/api/v1/deals/{id}/quotations`, `/api/v1/quotations/*`; `QuotationsService`, `ExpiryService` |
| approvals | Director approval | Queue of pending quotations, approve, return with note | `/api/v1/approvals`, `/api/v1/quotations/{id}/approve`, `/return` |
| reports | Monthly numbers | Deals won, total, accepted of sent for a Dhaka month | `/api/v1/reports/monthly` |
| audit | Change history | Write events in the caller's transaction; read a deal's history | `AuditService.record()`, `AuditService.listForDeal()` |
| health | Liveness | Database ping | `/api/v1/health` |

### Web (`web/src/`)

| Component | Purpose | Responsibilities |
|---|---|---|
| api client | One way to call the API | Typed `fetch` wrapper; bearer token; refresh once on 401; problem+json to a readable message |
| auth context | Signed-in user | Holds tokens in memory and session storage; exposes role; sign-out |
| pages | Screens | `SignInPage`, `DealsPage`, `DealDetailPage`, `QuotationEditorPage`, `ApprovalsPage`, `MonthlyNumbersPage`, `PriceListPage` |
| components | Shared UI | `Money` (৳ with lakh grouping), `StatusBadge`, `DataTable` with paging, `FormField` with label and error, `HistoryList`, `ConfirmDialog` |
| routing | Navigation | React Router; role-based menu; redirect to sign in |
| styles | One look | One CSS file of design tokens (colours, spacing, type) plus CSS modules per component |

### Browser tests (`e2e/`)

| Component | Purpose |
|---|---|
| playwright.config.ts | Starts the API (PGlite, seeded, fixed clock) and the built web app with `webServer`; Chromium |
| tests | Four main flows from story P4, named after the case |
| fixtures | Sign-in helper with seeded users |

## Component methods


Signatures in TypeScript. `Ctx` is the caller context `{ userId: string; role: 'salesperson' | 'sales_director' }`. `Tx` is a Drizzle transaction. Detailed business rules are in the SRS (SRS-F01 to SRS-F22).

### Pure rules (no framework or database)

| File | Function | Input | Output |
|---|---|---|---|
| quotations/quotation.rules.ts | `priceLines(lines, products)` | `{ productId, quantity }[]`, product map | `{ lines: PricedLine[], totalPoisha: bigint }` or a validation error per line |
| quotations/quotation.rules.ts | `needsApproval(totalPoisha)` | `bigint` | `boolean` (`> 10_000_000n`) |
| quotations/quotation.rules.ts | `nextStatus(current, action, ctx)` | status, action (`submit`, `approve`, `return`, `send`, `accept`, `reject`, `expire`, `cancel`), `{ needsApproval, validUntil, today }` | `{ ok: true, status }` or `{ ok: false, code }` |
| quotations/quotation.rules.ts | `validUntil(sentAt)` | `Date` (UTC) | Dhaka date string, send date + 15 days |
| quotations/quotation.rules.ts | `isExpired(validUntil, today)` | two Dhaka dates | `boolean` |
| quotations/quotation.rules.ts | `nextVersion(versions)` | `number[]` | `max + 1` |
| deals/deal.rules.ts | `canChangeStage(current, next)` | stages | `{ ok }` or `{ code: 'WON_ONLY_BY_ACCEPTANCE' \| 'DEAL_CLOSED' }` |
| reports/report.rules.ts | `parseMonth(text, today)` | `YYYY-MM` or undefined | `{ startUtc, endUtc }` for the Dhaka month, or a validation error |
| common/money.ts | `toPoisha(decimal)`, `fromPoisha(poisha)` | string / bigint | bigint / `"63000.00"` |
| common/clock.ts | `Clock.now()`, `Clock.dhakaDate(date?)` | — | `Date`, `YYYY-MM-DD` |

### Services

| Service | Method | Returns |
|---|---|---|
| AuthService | `login(email, password, ip)`, `refresh(token)`, `logout(token)`, `me(ctx)` | tokens / user |
| CustomersService | `create(ctx, dto)`, `update(ctx, id, dto)`, `get(ctx, id)`, `list(ctx, query)` | customer / page |
| ProductsService | `create(ctx, dto)`, `update(ctx, id, dto)`, `list(ctx, query)`, `getActiveByIds(ids)` | product / page / map |
| DealsService | `create(ctx, dto)`, `update(ctx, id, dto)`, `lose(ctx, id, reason)`, `get(ctx, id)`, `list(ctx, query)`, `findOwned(ctx, id, tx)`, `history(ctx, id, query)` | deal / page |
| QuotationsService | `create(ctx, dealId, dto)`, `replaceLines(ctx, id, dto)`, `get(ctx, id)`, `listForDeal(ctx, dealId)`, `submit(ctx, id)`, `send(ctx, id)`, `revise(ctx, id)`, `accept(ctx, id)`, `reject(ctx, id, reason)` | quotation / list |
| ApprovalsService | `queue(ctx, query)`, `approve(ctx, id)`, `returnToDraft(ctx, id, note)` | page / quotation |
| ExpiryService | `expireIfDue(quotation, tx)`, `sweep()` | quotation / count |
| ReportsService | `monthly(ctx, month?)` | `{ month, deals_won, won_total, quotations_sent, quotations_accepted }` |
| AuditService | `record(tx, event)`, `listForDeal(dealId, query)` | void / page |

## Services


Services orchestrate the pure rules, the database and the audit trail. Every state change runs in one database transaction that also writes its audit event.

| Service | Orchestration |
|---|---|
| AuthService | Finds the user by email, verifies argon2id, issues a 15-minute access token and a 7-day refresh token (stored hashed, one family per sign-in). On refresh, revokes the used token and issues a new one; reuse of a revoked token revokes the whole family. |
| DealsService | Loads deals through `findOwned`, which adds `salesperson_id = ctx.userId` for salespeople and answers 404 when nothing is found. Stage changes go through `canChangeStage`. `lose` cancels the deal's open quotations and writes one audit event per change. |
| QuotationsService | `create` and `replaceLines` load active products, call `priceLines`, save lines with name and price snapshots and the total, and set `needs_approval`. Every action loads the quotation with its deal through `findOwned`, calls `ExpiryService.expireIfDue`, then `nextStatus`; refused moves become 409 with the rule's code. `send` sets `sent_at` and `valid_until` and moves the deal to `proposal`. `revise` copies lines at their snapshot prices into version `nextVersion`. |
| QuotationsService.accept | In one transaction: lock the deal row (`SELECT ... FOR UPDATE`), re-read the quotation, expire if due, check `nextStatus(sent, accept)`, set the quotation accepted, set the deal won with total and time, cancel the deal's other open quotations, record audit events. Any error rolls everything back. A second concurrent acceptance waits for the lock, then finds the deal won and answers 409 `DEAL_CLOSED`. |
| ApprovalsService | Director only (role guard). `approve` and `returnToDraft` use `nextStatus` and record audit events; the return note is required. |
| ExpiryService | `expireIfDue` sets a sent quotation past `valid_until` to expired with actor `system`. `sweep` runs at 00:05 Asia/Dhaka (disabled in tests by `EXPIRY_SWEEP_ENABLED=false`) and expires all overdue sent quotations in one statement, writing an audit event for each. |
| ReportsService | Director only. Uses `parseMonth` for the Dhaka month range and three aggregate queries: deals with `won_at` in range (count and sum of `won_amount_poisha`), quotations with `sent_at` in range, quotations with `accepted_at` in range. |
| AuditService | `record` inserts into `audit_events` with the caller's transaction; the database trigger refuses UPDATE and DELETE on that table. |

## Component dependencies


### Dependency matrix

Rows depend on columns (✓). There are no cycles: `audit` and `common` depend on nothing but `database`.

| | common | database | auth | customers | products | deals | quotations | audit |
|---|---|---|---|---|---|---|---|---|
| auth | ✓ | ✓ | | | | | | |
| customers | ✓ | ✓ | ✓ | | | | | ✓ |
| products | ✓ | ✓ | ✓ | | | | | ✓ |
| deals | ✓ | ✓ | ✓ | ✓ | | | | ✓ |
| quotations | ✓ | ✓ | ✓ | | ✓ | ✓ | | ✓ |
| approvals | ✓ | ✓ | ✓ | | | | ✓ | ✓ |
| reports | ✓ | ✓ | ✓ | | | | | |
| audit | ✓ | ✓ | | | | | | |

### Communication patterns

- **Web to API:** synchronous JSON over HTTP; the access token in the `Authorization` header; one refresh attempt on 401.
- **Inside the API:** in-process method calls; services receive the caller context; no events or queues.
- **API to database:** Drizzle queries; one transaction per state change; the audit event is part of the same transaction.
- **Scheduled work:** the expiry sweep is an in-process cron job.

### Data flow: accepting a quotation

```mermaid
sequenceDiagram
    participant W as Web app
    participant C as QuotationsController
    participant S as QuotationsService
    participant DB as PostgreSQL
    W->>C: POST /api/v1/quotations/{id}/accept
    C->>S: accept(ctx, id)
    S->>DB: BEGIN
    S->>DB: SELECT deal FOR UPDATE (owner-scoped)
    S->>DB: SELECT quotation
    S->>S: expire if due, then nextStatus(sent, accept)
    S->>DB: UPDATE quotation SET accepted
    S->>DB: UPDATE deal SET won, amount, time
    S->>DB: UPDATE other open quotations SET cancelled
    S->>DB: INSERT audit events
    S->>DB: COMMIT
    S-->>C: accepted quotation and won deal
    C-->>W: 200 JSON
```

Text alternative: the web app posts the acceptance; the controller calls the service; the service opens a transaction, locks the deal row, reads the quotation, applies expiry and the status rule, updates the quotation, the deal and the other open quotations, writes the audit events and commits, then returns the result. If any step fails, the transaction rolls back and nothing changes.

## Data model (ERD)


All tables use a UUID v7 primary key `id` and `created_at` and `updated_at` timestamps (`timestamptz`, UTC). Money is stored as whole poisha in `bigint` columns (1 taka = 100 poisha).

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : holds
    USERS ||--o{ DEALS : "owns as salesperson"
    USERS ||--o{ CUSTOMERS : creates
    USERS ||--o{ QUOTATIONS : approves
    USERS ||--o{ AUDIT_EVENTS : "acts in"
    CUSTOMERS ||--o{ DEALS : "is offered"
    DEALS ||--o{ QUOTATIONS : "has versions"
    DEALS |o--o| QUOTATIONS : "won by"
    QUOTATIONS ||--o{ QUOTATION_LINES : lists
    QUOTATIONS |o--o{ QUOTATIONS : "revised from"
    PRODUCTS ||--o{ QUOTATION_LINES : "priced in"
    DEALS ||--o{ AUDIT_EVENTS : "has history"

    USERS {
        uuid id PK
        text email UK
        text password_hash
        text full_name
        text role "salesperson, sales_director"
        boolean is_active
    }
    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        uuid family_id
        text token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
    }
    CUSTOMERS {
        uuid id PK
        text name
        text name_bn
        text phone
        text email
        uuid created_by FK
    }
    PRODUCTS {
        uuid id PK
        text sku UK
        text name
        text name_bn
        bigint unit_price_poisha "greater than 0"
        boolean is_active
    }
    DEALS {
        uuid id PK
        uuid customer_id FK
        uuid salesperson_id FK
        text title
        bigint expected_amount_poisha "greater than 0"
        text stage "new, qualified, proposal, won, lost"
        text lost_reason
        timestamptz lost_at
        uuid won_quotation_id FK
        bigint won_amount_poisha
        timestamptz won_at
    }
    QUOTATIONS {
        uuid id PK
        uuid deal_id FK
        int version "unique with deal_id"
        text status "draft, pending_approval, approved, sent, accepted, rejected, expired, cancelled"
        bigint total_poisha
        boolean needs_approval
        uuid approved_by FK
        timestamptz approved_at
        text return_note
        timestamptz sent_at
        date valid_until
        timestamptz accepted_at
        timestamptz rejected_at
        text rejection_reason
        timestamptz cancelled_at
        uuid revised_from_id FK
    }
    QUOTATION_LINES {
        uuid id PK
        uuid quotation_id FK
        int position
        uuid product_id FK
        text product_name "snapshot"
        bigint unit_price_poisha "snapshot"
        int quantity "at least 1"
        bigint line_total_poisha
    }
    AUDIT_EVENTS {
        uuid id PK
        text entity_type "deal, quotation, customer, product"
        uuid entity_id
        uuid deal_id FK
        text action
        jsonb before
        jsonb after
        uuid actor_id FK "null for system"
        timestamptz occurred_at
    }
```

Text alternative: a user holds refresh tokens, owns deals as salesperson, creates customers, approves quotations and acts in audit events. A customer is offered many deals. A deal has many quotation versions and may be won by one of them. A quotation lists many lines and may be revised from an earlier quotation. A product is priced in many quotation lines. A deal has many audit events.

### Keys, constraints and indexes

| Table | Constraint or index | Purpose |
|---|---|---|
| users | `uq_users_email` | One account per email |
| products | `uq_products_sku`; CHECK `unit_price_poisha > 0` | Unique SKU; no free or negative price |
| deals | `idx_deals_salesperson_id_stage`, `idx_deals_customer_id`; CHECK `expected_amount_poisha > 0`; CHECK stage in the five values | Fast owner, stage and customer lists |
| quotations | `uq_quotations_deal_id_version`; `idx_quotations_status_valid_until`; CHECK status in the eight values | Unique version per deal; fast expiry sweep |
| quotation_lines | CHECK `quantity >= 1`; CHECK `line_total_poisha = unit_price_poisha * quantity` | Rule 02 enforced by the database as well as the code |
| audit_events | `idx_audit_events_deal_id_occurred_at`; trigger refusing UPDATE and DELETE | Fast history view; history cannot be changed |
| refresh_tokens | `uq_refresh_tokens_token_hash` | Look-up by hashed token |

Text columns hold UTF-8, NFC-normalised. Customer and product search uses `ILIKE` over the English and Bangla name columns.

## Design decisions

| Question | Decision |
|---|---|
| Grouping | One NestJS module per capability plus common and database modules |
| Business rules | Pure functions in `*.rules.ts`, unit-tested and property-tested |
| Ownership | Owner-scoped data access; 404 for another salesperson's deal |
| History | Audit event in the same transaction; append-only trigger |
| Expiry sweep | In-process cron at 00:05 Asia/Dhaka; disabled in tests |
| Web | React Router pages, one typed API client, plain CSS with tokens |
| Browser tests | Playwright webServer starts API on PGlite and the built web app |
