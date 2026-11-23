# NDS Technology

Corporate website platform for **NDS Technology**, serving Saudi Arabia and Egypt in Arabic and English.

## Technology
- Web: Next.js (App Router) + TypeScript
- API: Laravel 13 (REST, API-first modular monolith)
- Database: PostgreSQL
- Local infrastructure: Docker Compose

## Market and locale routing
- `/sa/ar` — Saudi Arabia, Arabic
- `/sa/en` — Saudi Arabia, English
- `/eg/ar` — Egypt, Arabic
- `/eg/en` — Egypt, English

Market configuration and translated content must remain data-driven. Do not hard-code country-specific business rules into shared UI components.

## Repository layout
```
apps/
  web/       Next.js website
  api/       Laravel API (bootstrap instructions in apps/api/README.md)
infra/       Local development services
docs/        Architecture and engineering decisions
```

## Quick start
1. Copy `.env.example` to `.env` and adjust local values.
2. Start PostgreSQL: `docker compose -f infra/docker-compose.yml up -d`.
3. Set up the web app: `cd apps/web && npm install && npm run dev`.
4. Bootstrap the Laravel API by following `apps/api/README.md`.

The API and database are intentionally separate from every NDS ERP environment. Never place ERP credentials, production data, or secrets in this repository.

## Project status
Initial repository scaffold. The frontend is a minimal Next.js application; the Laravel application must be bootstrapped locally before API development.
