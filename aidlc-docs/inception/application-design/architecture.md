# Architecture

BMAD agent: Architect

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

## How the parts talk

| From | To | How |
|---|---|---|
| Browser | Web app | HTTPS; static files served by nginx (Docker) or Vite preview (tests) |
| Web app | API | JSON over HTTP at `/api/v1`; bearer access token; refresh on 401; nginx or the Vite proxy forwards `/api/` |
| Controllers | Services | In-process calls with the caller's context (user id, role) |
| Services | PostgreSQL | Drizzle ORM; owner-scoped queries for salespeople; transactions for every change and its audit event |
| Quotation service | Deal row | `SELECT ... FOR UPDATE` during acceptance so two acceptances cannot both win |
| Expiry sweep | Quotation service | In-process call at 00:05 Asia/Dhaka |
| Playwright | Web app and API | `webServer` starts the API (PGlite, seeded, fixed clock) and the built web app |

## Deployment

`docker compose up` starts three containers with no `.env` needed (every setting has a default):

| Service | Image | Port | Notes |
|---|---|---|---|
| db | postgres:17-alpine | internal | Health check `pg_isready` |
| api | built from `api/Dockerfile` | 3000 | Waits for a healthy db; runs migrations and seed data, then serves; health check `GET /api/v1/health` |
| web | built from `web/Dockerfile` (nginx) | 8080 | Waits for a healthy api; forwards `/api/` to the api |

Tests do not need Docker: API tests and browser tests run PostgreSQL in-process with PGlite.
