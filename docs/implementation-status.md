# Implementation Status

Last updated: 2026-11-24

## Repository and boundaries
- Repository: `moh222salah/nds-tech`, branch `main`.
- Architecture: Next.js App Router + TypeScript, Laravel 13 REST API, PostgreSQL.
- This is an independent corporate website and CMS. It does not connect to, modify, or share credentials or databases with any NDS ERP environment.

## Implemented foundations
- Public market/locale routes for Saudi Arabia and Egypt, Arabic and English.
- Server-rendered content resolution by exact market + locale, with no silent language fallback.
- Laravel 13 API with PostgreSQL configuration and Sanctum authentication.
- Next.js server-side BFF with HttpOnly session cookie handling; API tokens are not exposed to browser storage.
- Bilingual CMS page editor, page listing, draft save, revision snapshots, review, approval, publish and archive transitions.
- Published-page and published-content draft-copy workflows: create independent drafts, edit/review/approve them, then promote while archiving the previous live record.
- Bilingual page SEO title and description fields are persisted and returned to the public site for localized document metadata.
- Page editor preserves existing localized body data (including navigation and footer) when saving titles, summaries and SEO fields.
- Shared content engine and admin APIs for services, industries, projects and articles.
- Localized public content endpoints for supported content collections.
- Public contact intake with consent validation, rate limiting and honeypot handling.
- Leads inbox and permission-protected status/assignment management.
- Media library with protected upload/list/delete, localized alt text/captions, MIME and size checks, generated storage paths, SHA-256 checksum and image dimensions.
- Role and permission catalog with server-side authorization policies.
- Administrator directory, user creation, role assignment and protected role updates.
- Super-admin protections: prevent self-removal of super-admin access and prevent demoting the last super-admin.
- Responsive dashboard modules for pages, content collections, media, leads, users/roles, bilingual navigation/footer editing, SEO redirects, market settings, activity log, and a dedicated publishing workspace with status filters, workflow actions, scheduling, page revision inspection and content-entry revision history with actor, timestamp, status and immutable JSON snapshots.
- Overview dashboard metrics are loaded from permission-scoped API aggregates: page/content states, leads, translation completeness, scheduled publishing queue and latest audit activity; sample KPI/activity data has been removed.
- Navigation/footer data is stored in localized home-page content and rendered as market/locale-specific links and section anchors.
- Redirect manager supports protected create/list/activate/deactivate/delete actions for validated 301/302 rules. Public middleware checks active rules before rendering localized pages.
- Market settings are independently stored per market and locale, including brand name, tagline, contact details and social links. The public API resolves the matching settings only; the localized public footer now renders configured email, phone, address and social links.
- Administrative mutation requests are recorded with actor, route/action, affected resource context, response status and timestamp; access to the audit viewer is permission-protected.
- Approved pages and content entries can be scheduled. A Laravel scheduler command promotes due content, preserves current published versions until replacement time, records revisions and emits audit events.
- Dynamic localized sitemap generation from published home-page translations and all published service, industry, project and article detail URLs across their enabled market/locale combinations; robots policy excludes admin/API paths.
- GitHub Actions workflows for SQLite and PostgreSQL API test suites, TypeScript/production build, Playwright browser checks and Docker image builds.

## Latest verification (2026-11-24)

- Current source branch: `main`; feature and deployment commits are recorded in the Git history.
- API run `45465146432`: **51 tests passed, 180 assertions** on both ephemeral SQLite and PostgreSQL 17, including sitemap coverage for published content details.
- Web run `45465579194` was cancelled while the authenticated workflow suite was being made deterministic; the replacement Web CI run `45466023258` is pending/in progress on the latest source. TypeScript and production build passed on the preceding run; the new browser suite adds seven authenticated admin workflow checks to the ten existing checks.
- Docker run `45465146399`: Compose configuration validation and both Laravel API and Next.js standalone image builds completed successfully on the API+sitemap commit. A new Docker build is running for the latest web-test-only changes.

## Verified on GitHub Actions
- API commit `8caf0aba813c601b5aa364dd1cd9718ffee6c84a`: 46 tests passed, 155 assertions.
- Web commit `0bf837e903aef86fb82da2a3e439f37b2b0518b9`: TypeScript check and Next.js production build passed.
- Web commit `39427b1c937d16769af6d8185b461c31a160818f`: TypeScript check and Next.js production build passed after the publishing workspace and revision-history proxy were added.
- CI caught and helped correct namespace registration, draft workflow routing, template-literal syntax, CSS Module selector issues, SEO editor state wiring, redirect form typing, BFF method support, scheduler registration and content-role test setup during implementation.

## Container runtime baseline

- Multi-stage Dockerfiles build the Laravel API and Next.js standalone web application.
- Compose defines PostgreSQL, API, web and a dedicated scheduler, with persistent database/media/runtime volumes and health checks.
- Migrations and seeding remain explicit operator actions; container startup does not mutate the database.
- An operator-run backup script exports PostgreSQL and uploaded media into a timestamped archive and writes a SHA-256 checksum; off-host encryption/retention remain deployment responsibilities.
- Seventeen Playwright E2E checks are now authored: the original ten public/authentication/permission checks plus seven authenticated admin checks for bilingual page creation, service draft creation, media upload, redirect creation, market settings, activity log and revision inspection. The latest run is pending; full review/approval/publish/schedule transition journeys remain outstanding.

## Still required before production
- Live PostgreSQL provisioning, backups, deployment, domain/TLS, environment secrets and operational monitoring.
- Secure first Super Admin provisioning in the deployment environment; no default administrator or password is seeded.
- Configure and monitor the dedicated Compose scheduler service, including timezone, process restart policy and alerting.
- Expand browser E2E coverage to authenticated permissions, bilingual editing, file uploads, redirects, market settings, audit log and scheduled publishing.
- Advanced per-page SEO controls (canonical URL, index/follow directives and structured data); localized sitemap now includes published content details.
- Revision rollback/restore actions with permission checks and immutable before/after snapshots.
- Finish permissions-aware UI states for every administration section; unfinished sections must not be presented as live functionality.

## Deployment and data safety
- CI runs the full API suite against ephemeral SQLite and PostgreSQL 17; no production PostgreSQL instance has been provisioned or migrated.
- No production website has been deployed or browser-verified.
- No production database has been accessed or changed.
- Do not connect this project to ERP credentials, ERP databases or production ERP infrastructure.
