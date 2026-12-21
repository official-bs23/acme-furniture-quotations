# Execution Plan

## Detailed Analysis Summary

### Change Impact Assessment
- **User-facing changes**: Yes. New web screens for salespeople and the sales director, backed by a new REST API.
- **Structural changes**: Yes. Three parts: a NestJS API with 9 modules and a daily expiry job (`api/`), a React web app (`web/`), and Playwright browser tests (`e2e/`).
- **Data model changes**: Yes. New PostgreSQL schema with 8 tables, an append-only audit trigger, migrations and seed data.
- **API changes**: Yes. New REST contracts under `/api/v1`, documented in OpenAPI.
- **NFR impact**: Yes. Security baseline (application rules), atomic acceptance with a row lock, Dhaka business dates, exact money in poisha, Bangla names, accessible screens.

### Risk Assessment
- **Risk Level**: Medium (the hand-in deadline of 20 December 2026 has passed; correctness rules around approval, expiry and acceptance)
- **Rollback Complexity**: Easy (greenfield; every step is a small commit)
- **Testing Complexity**: Complex (71 acceptance criteria, concurrency and rollback cases, time boundaries, property-based tests for pure functions, browser tests)

## Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request"])

    subgraph INCEPTION["INCEPTION PHASE"]
        WD["Workspace Detection: COMPLETED"]
        RE["Reverse Engineering: SKIP"]
        RA["Requirements Analysis: COMPLETED"]
        US["User Stories: COMPLETED"]
        WP["Workflow Planning: IN PROGRESS"]
        AD["Application Design: EXECUTE"]
        UG["Units Generation: SKIP"]
    end

    subgraph CONSTRUCTION["CONSTRUCTION PHASE"]
        FD["Functional Design: SKIP"]
        NFRA["NFR Requirements: SKIP"]
        NFRD["NFR Design: SKIP"]
        ID["Infrastructure Design: SKIP"]
        CG["Code Generation, planning and generation: EXECUTE"]
        BT["Build and Test: EXECUTE"]
    end

    subgraph OPERATIONS["OPERATIONS PHASE"]
        OPS["Operations: PLACEHOLDER"]
    end

    Start --> WD
    WD --> RA
    RA --> US
    US --> WP
    WP --> AD
    AD --> CG
    CG --> BT
    BT --> End(["Complete"])

    style WD fill:#4CAF50,stroke:#1B5E20,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,color:#fff
    style WP fill:#FFA726,stroke:#E65100,color:#000
    style AD fill:#FFA726,stroke:#E65100,color:#000
    style CG fill:#FFA726,stroke:#E65100,color:#000
    style BT fill:#FFA726,stroke:#E65100,color:#000
    style RE fill:#BDBDBD,stroke:#424242,color:#000
    style UG fill:#BDBDBD,stroke:#424242,color:#000
    style FD fill:#BDBDBD,stroke:#424242,color:#000
    style NFRA fill:#BDBDBD,stroke:#424242,color:#000
    style NFRD fill:#BDBDBD,stroke:#424242,color:#000
    style ID fill:#BDBDBD,stroke:#424242,color:#000
```

Text alternative: Workspace Detection, Requirements Analysis and User Stories are completed; Workflow Planning is in progress; Application Design, Code Generation, and Build and Test will run; Reverse Engineering, Units Generation, Functional Design, NFR Requirements, NFR Design and Infrastructure Design are skipped.

## Phases to Execute

### INCEPTION PHASE
- [x] Workspace Detection (COMPLETED)
- [x] Reverse Engineering (SKIPPED: greenfield)
- [x] Requirements Analysis (COMPLETED)
- [x] User Stories (COMPLETED)
- [x] Execution Plan (COMPLETED)
- [x] Application Design - EXECUTE (COMPLETED)
  - **Rationale**: 9 API modules and the web screens with responsibilities, methods and dependencies to define; the module rules also require the architecture diagram and the ERD in `inception/application-design/` before code.
- [x] Units Generation - SKIP
  - **Rationale**: The three parts (api, web, e2e) are fixed by the requirements and are defined with their boundaries in Application Design; they are built in one sequence, so no separate unit breakdown is needed.

### CONSTRUCTION PHASE
- [x] Functional Design - SKIP
  - **Rationale**: Business rules are already specified to test level: SRS-F01 to SRS-F22, decisions D1 to D15, and 71 acceptance criteria with passing and failing values.
- [x] NFR Requirements - SKIP
  - **Rationale**: Tech stack and NFRs are already decided and recorded (NFR-1 to NFR-12, SRS-N01 to SRS-N12, security and access control).
- [x] NFR Design - SKIP
  - **Rationale**: NFR Requirements is skipped; NFR patterns (row lock for acceptance, append-only audit trigger, injectable Dhaka clock, redacted logging) are placed by Application Design.
- [x] Infrastructure Design - SKIP
  - **Rationale**: No cloud deployment; the local run with docker compose (db, api, web) is produced in Code Generation.
- [ ] Code Generation - EXECUTE (ALWAYS)
  - **Rationale**: Implementation planning and code generation needed.
- [ ] Build and Test - EXECUTE (ALWAYS)
  - **Rationale**: Build, test, and verification needed.

### OPERATIONS PHASE
- [ ] Operations - PLACEHOLDER
  - **Rationale**: Future deployment and monitoring workflows.

## Estimated Timeline
- **Total Phases**: 3 remaining stages (Application Design, Code Generation, Build and Test)
- **Estimated Duration**: About 14 hours of work.

## Success Criteria
- **Primary Goal**: A working quotation tool that meets the brief's eight asks and the module rules.
- **Key Deliverables**: NestJS API with migrations and seed data; React screens; Playwright tests; OpenAPI at `docs/api/openapi.yaml`; unit, API, property-based, web and browser tests; Dockerfile and `.dockerignore` per part; docker compose; Makefile; README; SUBMISSION.md.
- **Quality Gates**: all tests pass on a fresh clone with `make install` and `make test`, no `.env` and no Docker; API coverage 80% or more, web 65% or more; every linter (ESLint, stylelint, html-validate, hadolint, yamllint, Redocly) at 0 errors and 0 warnings; complexity 15 or less; duplication under 5%; no high or critical vulnerabilities; no secrets in history; `docker compose up` works with no `.env`; OpenAPI in step with the code.
