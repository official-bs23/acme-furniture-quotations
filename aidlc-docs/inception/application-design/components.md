# Components

BMAD agent: Architect

## API (`api/src/`)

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

## Web (`web/src/`)

| Component | Purpose | Responsibilities |
|---|---|---|
| api client | One way to call the API | Typed `fetch` wrapper; bearer token; refresh once on 401; problem+json to a readable message |
| auth context | Signed-in user | Holds tokens in memory and session storage; exposes role; sign-out |
| pages | Screens | `SignInPage`, `DealsPage`, `DealDetailPage`, `QuotationEditorPage`, `ApprovalsPage`, `MonthlyNumbersPage`, `PriceListPage` |
| components | Shared UI | `Money` (৳ with lakh grouping), `StatusBadge`, `DataTable` with paging, `FormField` with label and error, `HistoryList`, `ConfirmDialog` |
| routing | Navigation | React Router; role-based menu; redirect to sign in |
| styles | One look | One CSS file of design tokens (colours, spacing, type) plus CSS modules per component |

## Browser tests (`e2e/`)

| Component | Purpose |
|---|---|
| playwright.config.ts | Starts the API (PGlite, seeded, fixed clock) and the built web app with `webServer`; Chromium |
| tests | Four main flows from story P4, named after the case |
| fixtures | Sign-in helper with seeded users |
