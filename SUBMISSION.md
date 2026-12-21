# Submission

Fill this in, commit it, and send your repo link to the trainer. The trainer copies the YAML block below into the module's learner list.

## About you and the project

| | |
|---|---|
| Name | Sazzad Hossain |
| Repo | https://github.com/official-bs23/acme-furniture-quotations (public) |
| Project | project-3 |
| Track | code |
| Stack | node (nestjs) in api/, react in web/, playwright in e2e/; OpenAPI in docs/api/openapi.yaml |

## For the learner list

Keep two spaces of indentation. Use `stack` for one app at the repo root, or `parts` for apps in folders.

```yaml
  - name: Sazzad Hossain
    repo: official-bs23/acme-furniture-quotations
    project: project-3
    track: code
    parts:
      - folder: api
        stack: node
      - folder: web
        stack: react
      - folder: e2e
        stack: playwright
```

## Permitted stack names (short list)

| Kind | Names |
|---|---|
| Back end | node (express, nestjs), dotnet (asp.net, c#), php (laravel, symfony), go, rust, python (django, flask, fastapi), java (spring-boot), kotlin |
| Web | react (nextjs), vue (nuxt), angular, static (html) |
| Mobile | react-native (expo), flutter, android, ios (swift) |
| QA automation | playwright, cypress |

Back-end stacks must commit an OpenAPI document, for example docs/api/openapi.yaml.

## Before you send it

- [ ] The repo is public and the last commit is before the deadline. (The repo is public. The deadline was 20 December 2026; this work was finished after it, with real commit dates.)
- [x] _bmad/ is committed and every business document names its BMAD agent.
- [x] No <...> template line is left in aidlc-docs/ or README.md.
- [x] README.md explains setup, usage and tests.
- [x] Tests pass locally; no .env or secret is committed.
