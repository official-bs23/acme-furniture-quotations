# Acme Furniture quotations

A quotation tool for Acme Furniture's showroom in Dhaka. Salespeople record customers and deals, build quotations from the price list, send them, make new versions when a customer wants changes, and record whether the customer accepted or rejected. Any quotation above ৳ 1,00,000 waits for the sales director's approval before it can be sent. A sent quotation is valid for 15 days (Dhaka dates); after that it expires and cannot be accepted. Accepting a quotation is the only way a deal becomes Won, and it cancels the deal's other open versions in the same transaction. The sales director sees this month's real sales: deals won, their total, and how many sent quotations were accepted. Every change is kept in an append-only history.

The repository has three parts: `api/` (NestJS 11, Drizzle ORM, PostgreSQL 17), `web/` (React and Vite screens) and `e2e/` (Playwright browser tests). The OpenAPI document is in `docs/api/openapi.yaml`; the planning and design documents are in `aidlc-docs/`.

## Setup

You need Node.js 20.19 or newer (22 recommended, see `.nvmrc`) and, to run the whole system, Docker.

```sh
git clone https://github.com/official-bs23/acme-furniture-quotations.git
cd acme-furniture-quotations
make install
```

`make install` installs each part with `npm ci` and downloads Chromium for the browser tests. On Linux, Chromium may also need system libraries: `cd e2e && npx playwright install-deps chromium`.

No `.env` file is needed. To change a setting, copy `.env.example` to `.env` and edit it; never commit `.env`.

## Usage

```sh
docker compose up --build
```

This starts PostgreSQL, the API and the screens, applies the migrations and loads invented demo data dated around today.

- Screens: http://localhost:8080
- API: http://localhost:3000, with Swagger UI at http://localhost:3000/api/docs
- If port 3000 or 8080 is already in use, pick others, for example `API_HOST_PORT=3001 WEB_HOST_PORT=8081 docker compose up --build`.
- Sign in as the sales director `nusrat@acme-furniture.example` or a salesperson `tanvir@acme-furniture.example` (also `rina@` and `karim@`). The demo password is `demo-password-1` (the `SEED_USER_PASSWORD` default).

To reload the demo data with today's dates, run `docker compose down -v` first.

## Test

```sh
make test
```

This runs the API unit and API tests with coverage (Jest on an in-memory PostgreSQL, no database server needed), the screen tests with coverage (Vitest), and the browser tests (Playwright starts its own API and screens). One part at a time: `make test-api`, `make test-web` or `make test-e2e`.

```sh
make lint
```

This runs ESLint, Prettier, the TypeScript compiler and the duplication check in each part, stylelint and html-validate for the screens, Redocly for the OpenAPI document, and hadolint and yamllint when they are installed.
