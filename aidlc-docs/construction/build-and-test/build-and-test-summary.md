# Build and test summary

BMAD agent: Dev

## Build status

- **Build tools:** TypeScript compiler for the API (`api/dist/`), Vite for the screens (`web/dist/`)
- **Build status:** success
- **Fresh clone check (21 December 2026):** on a new clone with no `.env`, no Docker and no database server, `make install && make test` passed in about 41 seconds, and `make lint` passed. The same check passed again with Node 20.19.3 after the user's Mac (Node 20) showed errors: the test scripts used a Node 22-only flag and some web tools needed Node 22.
- **Containers:** `docker compose config` is valid; the image start command (migrate, seed, start) was run against a local PostgreSQL 16 server and answered health, sign-in, approvals and monthly numbers. `docker compose up --build` was run on the owner's Mac (Docker Desktop) on 2026-12-21 and all three services started; when port 3000 or 8080 is already taken, set `API_HOST_PORT` and `WEB_HOST_PORT`.

## Test execution summary

### Unit tests

- **API:** 4 suites with fast-check property tests (money, validity, Dhaka month ranges, totals), pass
- **Screens:** 4 files, 18 tests, pass

### API and integration tests

- **Suites:** 7 (epics A and B, C and D, E, F and G, H, platform, OpenAPI, demo data)
- **Scenarios:** every one of the 71 acceptance criteria has a test named after it (71 of 71 found by a name check)
- **Status:** pass

### Totals and coverage

| Part | Tests | Lines | Branches | Functions | Statements | Threshold |
|---|---|---|---|---|---|---|
| API | 88 | 96.3% | 87.3% | 91.9% | 95.1% | 80% |
| Screens | 18 | 99.2% | 91.7% | 96.3% | 97.0% | 65% |
| Browser | 5 | n/a | n/a | n/a | n/a | n/a |

### Quality checks

| Check | Result |
|---|---|
| ESLint (max warnings 0, complexity 15), Prettier, TypeScript strict | 0 errors, 0 warnings in each part |
| stylelint and html-validate (screens) | 0 errors, 0 warnings |
| Redocly lint of `docs/api/openapi.yaml` | valid, 0 warnings |
| hadolint (`api/Dockerfile`, `web/Dockerfile`) | 0 findings |
| yamllint (`docker-compose.yml`) | 0 findings |
| jscpd duplication | API 0.37%, screens 1.01% (limit 5%) |
| npm audit | 0 vulnerabilities in `api/`, `web/` and `e2e/` |
| gitleaks over the whole history | no leaks (8 reviewed false positives listed in `.gitleaksignore`) |
| Commit authors | every commit by rhossain, with no co-author lines |

## Overall status

- **Build:** success
- **All tests:** pass
- **Ready for hand-in:** yes, after a `docker compose up --build` run on a machine with Docker
