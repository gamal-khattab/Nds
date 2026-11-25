# Implementation Status

Last updated: 2026-11-25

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
- Page editor preserves existing localized body data (including navigation and footer) when saving titles, summaries and SEO fields, and exposes an editable localized body-content field.
- Shared content engine and admin APIs for services, industries, projects and articles.
- Localized public content endpoints for supported content collections.
- Published custom CMS pages resolve at `/{market}/{locale}/{slug}` with localized body content, navigation, footer and SEO metadata; the home route remains separately rendered. The page editor and collection editor now expose paired Arabic/English body-content fields, and the public home page renders its authored body text.
- Public sitemap includes every published page and every published service, industry, project and article detail route for its enabled market/locale combinations.
- Public contact intake with consent validation, rate limiting and honeypot handling.
- Leads inbox and permission-protected status/assignment management.
- Media library with protected upload/list/delete, localized alt text/captions, MIME and size checks, generated storage paths, SHA-256 checksum and image dimensions.
- Role and permission catalog with server-side authorization policies.
- Administrator directory, user creation, role assignment and protected role updates.
- Super-admin protections: prevent self-removal of super-admin access and prevent demoting the last super-admin.
- Responsive dashboard modules for pages, content collections, media, leads, users/roles, bilingual navigation/footer editing, SEO redirects, market settings, activity log, and a dedicated publishing workspace with status filters, workflow actions, scheduling, page revision inspection and content-entry revision history with actor, timestamp, status and immutable JSON snapshots.
- Page and content revision restoration is permission-protected and creates a fresh draft from the selected immutable snapshot; the currently published page/content and live URL remain unchanged until the restored draft passes review, approval and publishing.
- Overview dashboard metrics are loaded from permission-scoped API aggregates: page/content states, leads, translation completeness, scheduled publishing queue and latest audit activity; sample KPI/activity data has been removed.
- Navigation/footer data is stored in localized home-page content and rendered as market/locale-specific links and section anchors.
- Redirect manager supports protected create/list/activate/deactivate/delete actions for validated 301/302 rules. Public middleware checks active rules before rendering localized pages.
- Market settings are independently stored per market and locale, including brand name, tagline, contact details and social links. The public API resolves the matching settings only; the localized public footer now renders configured email, phone, address and social links.
- Administrative mutation requests are recorded with actor, route/action, affected resource context, response status and timestamp; access to the audit viewer is permission-protected.
- Approved pages and content entries can be scheduled. A Laravel scheduler command promotes due content, preserves current published versions until replacement time, records revisions and emits audit events.
- Dynamic localized sitemap generation from every published page and all published service, industry, project and article detail URLs across their enabled market/locale combinations; robots policy excludes admin/API paths.
- GitHub Actions workflows for SQLite and PostgreSQL API test suites, TypeScript/production build, Playwright browser checks and Docker image builds.

## Latest verification (2026-11-24)

- Current source branch: `main`; latest checked source commit: `543519433042a334b7e5450be90e9914d1388b7f`.
- API run `45561348601` (API source unchanged in subsequent web-only commits): **57 tests passed, 209 assertions** on ephemeral SQLite and PostgreSQL 17. Coverage includes localized custom pages, published-page sitemap paths, safe revision restoration and home-page body delivery.
- Web run `45561484675`: TypeScript check and Next.js production build passed; **19/19 Playwright browser tests passed**, including the bilingual editor and authenticated revision-restore BFF coverage.
- Docker run `45561596639` is validating Compose and building the Laravel API and Next.js standalone images. Compose validation passed; image builds are still running.
- Earlier Web run `45471196859` passed **17/17** browser E2E checks after correcting admin navigation selectors. A subsequent custom-page route test exposed a Next.js dynamic segment name conflict; the route was moved into the existing `[collection]` segment and the corrected current-source run is the one above.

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
- Nineteen Playwright E2E checks are authored and **19/19 passed** in Web CI: eleven public/authentication/permission checks and eight authenticated admin workflow checks. They cover bilingual page/content body submissions, media upload, redirects, market settings, activity, publishing history and authenticated revision-restore BFF forwarding. Full UI journeys for review/approval/publish/schedule/restore still need broader end-to-end coverage.

## Still required before production
- Live PostgreSQL provisioning, backups, deployment, domain/TLS, environment secrets and operational monitoring.
- Secure first Super Admin provisioning in the deployment environment; no default administrator or password is seeded.
- Configure and monitor the dedicated Compose scheduler service, including timezone, process restart policy and alerting.
- Expand browser E2E coverage to the complete review/approval/publish/schedule/restore lifecycle and permission boundaries across all modules.
- Advanced per-page SEO controls (custom canonical URL, index/follow directives, structured data and Open Graph authoring); current pages support localized SEO title/description and canonical route metadata.
- Run an isolated restore drill for the generated PostgreSQL + media backup bundle; the backup script is authored but has not been validated against a live container stack.
- Finish permissions-aware UI states for every administration section; unfinished sections must not be presented as live functionality.

## Deployment and data safety
- CI runs the full API suite against ephemeral SQLite and PostgreSQL 17; no production PostgreSQL instance has been provisioned or migrated.
- No production website has been deployed or browser-verified.
- No production database has been accessed or changed.
- Do not connect this project to ERP credentials, ERP databases or production ERP infrastructure.
