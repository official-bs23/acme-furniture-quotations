# Unit test instructions

BMAD agent: Dev

## Run

```bash
cd api && npm run test:unit   # pure rules, helpers and fast-check property tests
cd web && npm test            # screen tests with coverage (Vitest, Testing Library, jsdom)
```

## What they cover

- API (4 suites): quotation and deal rules (pricing, approval at exactly ৳ 1,00,000, status moves, 15-day validity, versions, stage changes), Dhaka dates and month ranges, money in poisha, config validation, and property tests for money round-trips, validity, month ranges and totals.
- Screens (4 files): sign in and sign out, deals list and new deal, deal detail with versions, history and Lost, the quotation editor and every action button by role, approvals, monthly numbers, price list, and the API client's token refresh and error handling.

## Expected result

- All tests pass.
- API coverage at least 80% lines, branches, functions and statements (enforced by Jest).
- Screen coverage at least 65% (enforced by Vitest).
