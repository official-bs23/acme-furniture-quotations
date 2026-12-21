# Application Design Plan

Scope: three parts: a NestJS API (`api/`) serving `/api/v1` with a daily expiry job, a React web app (`web/`), and Playwright browser tests (`e2e/`). Inputs: `requirements.md`, `srs.md`, `stories.md`.

## Design questions

Please answer every question by putting a letter after its [Answer]: tag. The recommended option is pre-filled; confirm or change it.

## Question 1
How should API components be grouped?

A) One NestJS module per business capability (auth, customers, products, deals, quotations, approvals, reports, audit) plus a common module (clock, money, errors, validation, paging, logging) and a database module

B) Layered folders (controllers, services, repositories) across the whole app

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
How should business rules be separated from frameworks?

A) Pure functions with no NestJS or database imports for the rules (quotation totals, the status flow, the approval threshold, validity dates, Dhaka month boundaries, money formatting); services orchestrate them with repositories and transactions

B) Business rules inside NestJS services next to database calls

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
How is ownership enforced in data access?

A) Deal-scoped repository methods take the caller's context (user id and role) and add salesperson_id for salespeople to every deal and quotation query; a missing row answers 404; controllers never pass the owner from the request

B) A PostgreSQL row-level security policy per table

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
How is the change history written?

A) One audit service called inside the same transaction as each change, recording entity, action, before, after, actor and time; an append-only trigger in the database

B) Database triggers on every table write the history automatically

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
How is the daily expiry sweep run?

A) In the same process with @nestjs/schedule at 00:05 Asia/Dhaka; it can be disabled by configuration so tests call the expiry service directly

B) A separate worker process

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
How is the web app structured?

A) React with React Router; one page component per screen; a small typed API client (fetch) shared by all pages; plain CSS with one set of design tokens; the API base path is /api so nginx (Docker) or the Vite proxy (development and browser tests) forwards it

B) A UI component library with its own theme

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
How do the browser tests start the app?

A) Playwright webServer starts the API with an in-process PGlite database (migrated and seeded, clock fixed by configuration) and the built web app with vite preview; no Docker or database server needed

B) Browser tests run against docker compose

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Execution checklist

- [x] Write `components.md`: each component's purpose, responsibilities and interfaces
- [x] Write `component-methods.md`: method signatures with inputs and outputs
- [x] Write `services.md`: service definitions and orchestration
- [x] Write `component-dependency.md`: dependency matrix, communication patterns and data flow
- [x] Write `architecture.md`: Mermaid flowchart of the parts and how they talk
- [x] Write `data-model.md`: Mermaid erDiagram of every table, key and link
- [x] Write `application-design.md` consolidating the above
- [x] Put a `BMAD agent:` line on every design document
- [x] Validate Mermaid syntax (no HTML tags in labels) and design consistency with the SRS and stories
