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
- Super-admin protections: prevent self-removal of super-admin access and prevent demoting the last super-admin; demotions are serialized with a database row lock to prevent concurrent requests from removing the final administrator.
- Dashboard access checks recognize every implemented module permission, including users, SEO, settings and activity; a duplicate System Settings navigation placeholder was removed instead of presenting market settings as a separate general-settings module.
- Responsive dashboard modules for pages, content collections, media, leads, users/roles, bilingual navigation/footer editing, SEO redirects, market settings, activity log, and a dedicated publishing workspace with status filters, workflow actions, scheduling, page revision inspection and content-entry revision history with actor, timestamp, status and immutable JSON snapshots.
- Page and content revision restoration is permission-protected and creates a fresh draft from the selected immutable snapshot; the currently published page/content and live URL remain unchanged until the restored draft passes review, approval and publishing.
- Overview dashboard metrics are loaded from permission-scoped API aggregates: page/content states, leads, translation completeness, scheduled publishing queue and latest audit activity; sample KPI/activity data has been removed.
- Navigation/footer data is stored in localized home-page content and rendered as market/locale-specific links and section anchors.
- Redirect manager supports protected create/list/activate/deactivate/delete actions for validated 301/302 rules. Public middleware checks active rules before rendering localized pages.
- Market settings are independently stored per market and locale, including brand name, tagline, contact details and social links. The public API resolves the matching settings only; the localized public footer now renders configured email, phone, address and social links.
- Administrative mutation requests are recorded with actor, route/action, affected resource context, response status and timestamp; access to the audit viewer is permission-protected.
- Approved pages and content entries can be scheduled. A Laravel scheduler command promotes due content, preserves current published versions until replacement time, records revisions including the full Arabic/English translation snapshot, and emits audit events.
- Dynamic localized sitemap generation from every published page and all published service, industry, project and article detail URLs across their enabled market/locale combinations; robots policy excludes admin/API paths.
- Baseline web security headers are set by Next.js (content-type, frame, referrer, permissions and a restrictive partial CSP policy). Docker Compose binds web/API published ports to loopback by default; a host-level Caddy HTTPS/reverse-proxy template is included.
- GitHub Actions workflows for SQLite and PostgreSQL API test suites, TypeScript/production build, Playwright browser checks and Docker image builds.

## Latest verification (2026-11-25)

- Current source branch: `main`; latest checked source commit before this status update: `cb8ee927b9cd30626e4b2dc14474c8b2a8110b25`.
- API run `45650990866`: **62 tests passed, 224 assertions** on ephemeral SQLite and PostgreSQL 17. Added regression coverage blocks unauthorized assignment of the `super-admin` role during both user creation and updates.
- Web run `45651938032`: TypeScript check and Next.js production build passed; **23/23 Playwright browser tests passed**. Added authenticated browser coverage for the full page submit-review → approve → publish path and ISO-timestamp scheduling.
- Docker run `45651375634`: Docker Compose configuration validation passed; Laravel API image build and Next.js standalone image build both passed. A newer source run `45651938048` is rebuilding both images after the CMS workflow changes.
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
- A dedicated GitHub Actions Backup Restore Drill run `45651798578` passed using the operator-facing `ops/restore.sh`: it started isolated Compose services, created a backup, verified its SHA-256 sidecar, restored PostgreSQL into a separate database and restored a media fixture. No production data was involved.
- Compose's host-published web/API ports default to loopback; the Caddy template assumes Caddy runs on the same host and must be configured with real domain names before use.
- Twenty-three Playwright E2E checks are authored and **23/23 passed** in Web CI: thirteen public/authentication/permission checks and ten authenticated admin workflow checks. They cover bilingual page/content body submissions, media upload, redirects, market settings, activity, revision BFF forwarding, page review/approval/publishing and scheduling. Full content-collection publishing journeys and permission-boundary checks across every module still need broader end-to-end coverage.

## Still required before production
- Live PostgreSQL provisioning, backups, deployment, domain/TLS, environment secrets and operational monitoring.
- Secure first Super Admin provisioning in the deployment environment; no default administrator or password is seeded.
- Configure and monitor the dedicated Compose scheduler service, including timezone, process restart policy and alerting.
- Expand browser E2E coverage to content-collection review/approval/publish/schedule/restore and permission boundaries across all modules; page publishing and scheduling browser paths now have coverage.
- General System Settings (integrations, notification channels, maintenance controls and global defaults) are not implemented; market/locale brand settings are implemented separately. The misleading duplicate navigation entry has been removed.
- Advanced per-page SEO controls (custom canonical URL, index/follow directives, structured data and Open Graph authoring); current pages support localized SEO title/description and canonical route metadata.
- Secure expiring previews for unpublished content, configurable contact-form fields/notifications, timezone-aware editorial scheduling and market-scoped role permissions remain open.
- The backup and restore scripts passed an isolated PostgreSQL + media recovery drill. A staging restore rehearsal, encrypted off-host retention and production restore procedure still require deployment infrastructure.
- Finish permissions-aware UI states for every administration section; unfinished sections must not be presented as live functionality.

## Deployment and data safety
- CI runs the full API suite against ephemeral SQLite and PostgreSQL 17; no production PostgreSQL instance has been provisioned or migrated.
- No production website has been deployed or browser-verified.
- No production database has been accessed or changed.
- Do not connect this project to ERP credentials, ERP databases or production ERP infrastructure.
