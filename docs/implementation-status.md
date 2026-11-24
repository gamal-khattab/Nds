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
- Published-page draft-copy workflow: create a separate draft from the live page, edit/review/approve it, and promote it while archiving the previous live record.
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
- Responsive dashboard modules for pages, content collections, media, leads, users/roles, bilingual navigation/footer editing, SEO redirects, market settings and activity log.
- Navigation/footer data is stored in localized home-page content and rendered as market/locale-specific links and section anchors.
- Redirect manager supports protected create/list/activate/deactivate/delete actions for validated 301/302 rules. Public middleware checks active rules before rendering localized pages.
- Market settings are independently stored per market and locale, including brand name, tagline, contact details and social links. The public API resolves the matching settings only.
- Administrative mutation requests are recorded with actor, route/action, affected resource context, response status and timestamp; access to the audit viewer is permission-protected.
- Approved pages and content entries can be scheduled. A Laravel scheduler command promotes due content, preserves the current published home page until replacement time, records revisions and emits audit events.
- Dynamic localized sitemap generation from published home-page translations and robots policy that excludes admin/API paths.
- GitHub Actions workflows for API tests and web type/build verification.

## Verified on GitHub Actions
- API commit `3c24c1bc523ba38841079d00916ab3e7e588e509`: 45 tests passed, 142 assertions.
- Web commit `2ce749ffcd645e174591fdd87f33659af4e765f3`: TypeScript check and Next.js production build passed.
- CI caught and helped correct namespace registration, draft workflow routing, template-literal syntax, CSS Module selector issues, SEO editor state wiring, redirect form typing, BFF method support and scheduler registration during implementation.

## Still required before production
- Live PostgreSQL provisioning, backups, deployment, domain/TLS, environment secrets and operational monitoring.
- Secure first Super Admin provisioning in the deployment environment; no default administrator or password is seeded.
- Production cron entry to invoke `php artisan schedule:run` every minute, plus monitoring and timezone configuration.
- Browser end-to-end tests for login, permissions, bilingual editing, file uploads, redirects, market settings, audit log and scheduled publishing.
- Draft-copy/version branch workflow for editing published content collections (services, industries, projects and articles).
- Advanced SEO controls (canonical/robots policy per page, structured data and richer sitemap coverage).
- Replace overview sample KPI/activity/schedule figures with reporting endpoints and real persisted events.
- Finish permissions-aware UI states for every administration section; unfinished sections must not be presented as live functionality.

## Deployment and data safety
- CI uses ephemeral SQLite for feature tests; PostgreSQL has not been provisioned or migrated in a live environment.
- No production website has been deployed or browser-verified.
- No production database has been accessed or changed.
- Do not connect this project to ERP credentials, ERP databases or production ERP infrastructure.
