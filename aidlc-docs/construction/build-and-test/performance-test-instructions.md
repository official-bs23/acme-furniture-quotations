# Performance test instructions

BMAD agent: Dev

## Requirements

The brief and the SRS set no response-time or throughput target for this project. The design keeps calls cheap: every list is paged (at most 100 rows), filters and sorts use indexed columns, and money and totals are computed in SQL or in memory for one quotation.

## How to measure if needed

1. `docker compose up --build`
2. Sign in to get a token:
   `curl -s -X POST localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' -d '{"email":"tanvir@acme-furniture.example","password":"demo-password-1"}'`
3. Run a load tool such as autocannon or k6 against `GET /api/v1/deals`, `GET /api/v1/quotations/{id}` and `GET /api/v1/reports/monthly` with that token, and read p95 latency and the error rate.

The API is stateless, so more API containers can be added behind a load balancer; the daily expiry sweep should then run in one container only (`JOBS_ENABLED=false` on the others).
