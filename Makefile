# The checker runs "make install" and then "make test" on a fresh clone. No database or .env is needed:
# the API tests use an in-memory PostgreSQL (PGlite) and the browser tests start their own servers.

PARTS := api web e2e
REDOCLY := REDOCLY_TELEMETRY=off npx --yes @redocly/cli@2.97.0

.PHONY: install test test-api test-web test-e2e lint build up

install:
	cd api && npm ci
	cd web && npm ci
	cd e2e && npm ci && npx playwright install chromium

test: test-api test-web test-e2e

test-api:
	cd api && npm test

test-web:
	cd web && npm test

test-e2e:
	cd e2e && npm test

lint:
	cd api && npm run lint
	cd web && npm run lint
	cd e2e && npm run lint
	$(REDOCLY) lint docs/api/openapi.yaml
	@if command -v hadolint >/dev/null; then hadolint api/Dockerfile web/Dockerfile; else echo "hadolint not installed: Dockerfile lint skipped"; fi
	@if command -v yamllint >/dev/null; then yamllint -s docker-compose.yml .yamllint.yml; else echo "yamllint not installed: YAML lint skipped"; fi

build:
	cd api && npm run build
	cd web && npm run build

up:
	docker compose up --build
