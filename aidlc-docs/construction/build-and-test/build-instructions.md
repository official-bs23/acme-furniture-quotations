# Build instructions

BMAD agent: Dev

## Prerequisites

- Node.js 20.19 or newer (22 recommended, `.nvmrc`) and npm 10
- Docker with Compose v2, only to run the whole system (`docker compose up --build`)
- No database server and no `.env` file are needed to build or test

## Build

```bash
make install   # npm ci in api/, web/ and e2e/, then downloads Chromium for Playwright
make build     # api: tsc to api/dist; web: type check and vite build to web/dist
```

## Build artifacts

- `api/dist/`: compiled API, migration runner (`database/migrate.js`), demo data loader (`database/seed-cli.js`), browser-test server (`e2e-server.js`)
- `web/dist/`: static screens served by nginx in the web container
- `docs/api/openapi.yaml`: exported from the running module graph with `cd api && npm run openapi:export`; a test fails if it is out of date

## Containers

```bash
docker compose up --build
```

- `db`: PostgreSQL 17 with a health check (`pg_isready`)
- `api`: applies migrations, loads demo data into an empty database, starts on port 3000; health check on `/api/v1/health`
- `web`: nginx (non-root) on port 8080, forwards `/api` to the API; starts after the API is healthy

Every setting has a local-only default in `docker-compose.yml` equal to `.env.example`, so a fresh clone needs no `.env`.

## Troubleshooting

- Port in use: stop the other service on 3000, 5432 or 8080.
- Demo dates look old: `docker compose down -v` and start again; the demo data is dated around the day it is loaded.
