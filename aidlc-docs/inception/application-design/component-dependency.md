# Component dependencies

BMAD agent: Architect

## Dependency matrix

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

## Communication patterns

- **Web to API:** synchronous JSON over HTTP; the access token in the `Authorization` header; one refresh attempt on 401.
- **Inside the API:** in-process method calls; services receive the caller context; no events or queues.
- **API to database:** Drizzle queries; one transaction per state change; the audit event is part of the same transaction.
- **Scheduled work:** the expiry sweep is an in-process cron job.

## Data flow: accepting a quotation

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
