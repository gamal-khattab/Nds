# NDS Technology

Corporate website platform for **NDS Technology**, serving Saudi Arabia and Egypt in Arabic and English, managed through a unified bilingual content and website administration dashboard.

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

Market and locale are separate dimensions. The public website renders only the selected locale; Arabic and English are managed together in the administration dashboard, not displayed together to public visitors.

## Global administration dashboard
A first-class, modern, responsive and highly interactive dashboard is a core product requirement. It must provide centralized control over the complete website: pages, navigation, services, solutions, case studies, news, media, SEO, forms, leads, market settings, locale content, users, roles, publishing and audit history.

Editors must enter Arabic and English content side by side in the same editing screen, with market-specific variants where required. The public site must select and render the matching language based on the active locale route or language selection. It must never expose both language versions together unless a specific bilingual comparison/editorial preview is explicitly requested.

See [Dashboard product requirements](docs/admin-dashboard.md).

## Repository layout
```
apps/
  web/       Next.js public website and administration UI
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

## Current implementation status
- The Next.js public landing-page starter is present.
- An initial admin UI prototype is available at `/admin` in non-production development only. It includes the paired Arabic/English editor and overview shell; its sample metrics are illustrative and it does not persist data.
- The admin prototype is intentionally hidden in production until authentication and server-side authorization exist.
- Laravel is not bootstrapped yet. No API endpoints, database migrations, persistent content storage or production-ready authentication have been delivered.
- A GitHub Actions web verification workflow checks TypeScript and the Next.js production build on relevant pushes and pull requests.

See [implementation status](docs/implementation-status.md), [API contract](docs/api-contract.md) and [logical data model](docs/data-model.md).
