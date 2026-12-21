# Component methods

BMAD agent: Architect

Signatures in TypeScript. `Ctx` is the caller context `{ userId: string; role: 'salesperson' | 'sales_director' }`. `Tx` is a Drizzle transaction. Detailed business rules are in the SRS (SRS-F01 to SRS-F22).

## Pure rules (no framework or database)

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

## Services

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
