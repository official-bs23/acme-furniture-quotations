# Services

BMAD agent: Architect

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
