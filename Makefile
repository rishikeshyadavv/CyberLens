# CyberLens — verification entry points (see AGENTS.md)
# Backend suite lives in backend/; frontend suite lives in frontend/.
.PHONY: test test-backend test-frontend lint coverage build

## Run every test suite (backend + frontend) — the "done when" gate.
test: test-backend test-frontend

test-backend:
	cd backend && python -m pytest -q

test-frontend:
	cd frontend && npm run test

## Backend + frontend linters (requires requirements-dev.txt, npm deps).
lint:
	cd backend && ruff check app tests
	cd frontend && npx eslint src

## Backend coverage report (requires pytest-cov from requirements-dev.txt).
coverage:
	cd backend && python -m pytest --cov=app --cov-report=term-missing -q

## Production frontend build.
build:
	cd frontend && npm run build
