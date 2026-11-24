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
- Dynamic localized sitemap generation from published home-page translations and robots policy that excludes admin/API paths.
- GitHub Actions workflows for API tests and web type/build verification.

## Latest verification (2026-11-24)

- Main head at the time of this update: `498db88634b655d105ac6c37992ba562b2f2c0de`.
- API run `45431224047`: **50 tests passed, 172 assertions**. This run includes the content revision history endpoint and author relationship.
- Web run `45431186257`: TypeScript check and Next.js production build both completed successfully. This run includes the content revision history UI.
- API run `45431386034` and Web run `45431385613` were triggered for the subsequent localized public contact/social footer change; their final status must be checked before treating that newest change as verified.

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
- Browser E2E coverage is being added for localized routes, login surface and unauthenticated admin redirect. Authenticated workflow coverage remains outstanding.

## Still required before production
- Live PostgreSQL provisioning, backups, deployment, domain/TLS, environment secrets and operational monitoring.
- Secure first Super Admin provisioning in the deployment environment; no default administrator or password is seeded.
- Production cron entry to invoke `php artisan schedule:run` every minute, plus monitoring and timezone configuration.
- Expand browser E2E coverage to authenticated permissions, bilingual editing, file uploads, redirects, market settings, audit log and scheduled publishing.
- Advanced SEO controls (canonical/robots policy per page, structured data and richer sitemap coverage).
- Finish permissions-aware UI states for every administration section; unfinished sections must not be presented as live functionality.
- Add browser-based end-to-end coverage for login, permissions, bilingual editing, uploads, redirects, market settings, audit log and scheduled publishing. Content-entry revision inspection is now implemented; automated browser coverage for that UI remains outstanding.

## Deployment and data safety
- CI uses ephemeral SQLite for feature tests; PostgreSQL has not been provisioned or migrated in a live environment.
- No production website has been deployed or browser-verified.
- No production database has been accessed or changed.
- Do not connect this project to ERP credentials, ERP databases or production ERP infrastructure.
