# Security test instructions

BMAD agent: Dev

## Automated checks

| Check | Command | Expected |
|---|---|---|
| Dependency vulnerabilities | `npm audit` in `api/`, `web/` and `e2e/` | 0 vulnerabilities, dev tools included |
| Lint and types | `make lint` | 0 errors, 0 warnings |
| Authentication and roles | `cd api && npm run test:api` (Epic E and platform suites) | 401 without a valid token, 403 for the wrong role, 404 for another salesperson's deal, quotation or history |
| Input validation | `cd api && npm run test:api` | 422 problem+json naming each bad field; malformed JSON answers 400, with no stack trace |
| Prices and totals | `cd api && npm run test:api` | totals, unit prices and approval are computed by the server; client totals are ignored |
| History | `cd api && npm run test:api` | the database refuses UPDATE and DELETE on `audit_events` |
| Logs | `cd api && npm run test:api` (platform suite) | no password or token in any log line |

## Secret scan of the whole history

```bash
gitleaks git .
git log --all --name-only --pretty=format: | sort -u | grep -E '^\.env$|\.pem$|\.key$'   # expected: no output
```

`.env` is ignored by `.gitignore`; only `.env.example` with local-only placeholder values is committed. gitleaks finds no secrets. `.gitleaksignore` lists eight reviewed false positives by fingerprint: SHA-256 file hashes in `_bmad/_config/files-manifest.csv` written by the BMAD installer, and an old documentation example of a refresh token (`k3Jd9xQm2...opaque`) that was never a real token and has since been replaced.
