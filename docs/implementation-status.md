# Implementation Status

Last updated: 2026-11-23

## Repository baseline
- Repository: `moh222salah/nds-tech`
- Branch: `main`
- Architecture: Next.js App Router + TypeScript, Laravel 13 REST API, PostgreSQL.
- This project is independent from all NDS ERP environments and databases.

## Delivered
- Next.js public landing-page starter and market/locale route handler at `/[market]/[locale]`.
- Validated market/locale middleware sets document `lang` and `dir`; public content resolution requests one locale only and does not silently fall back.
- Responsive admin UI prototype with paired Arabic/English editing and locale preview.
- Laravel 13 application under `apps/api`, PostgreSQL configuration and Sanctum token authentication.
- Public home-content API resolves only published content for the requested market and locale.
- CMS tables for pages, translations and immutable revisions.
- Role/permission tables, relationships, seeded role catalogue and server-side PagePolicy.
- Protected page API for listing, creating, reading and updating drafts; review, approval, publish, archive and revision-history endpoints.
- Publishing validates Arabic and English title/summary completeness; non-draft pages cannot be edited in place.
- Next.js admin login page and same-origin BFF routes for login/logout/profile and page create/read/update.
- Sanctum tokens are stored in an HttpOnly, SameSite=Lax cookie; the token is not exposed to browser JavaScript or local storage.
- Server-rendered admin route checks the current user and `pages.view` permission before rendering.
- GitHub Actions workflows for Next.js and Laravel.

## Verified
- Web CI for commit `77df5a6fbdbda56f54e03625c369e636284b1327`: TypeScript check and Next.js production build passed.
- API CI for commit `f4fcad53cf26b39e6e51f6f3c7ece51c6b790f6f`: Composer installation and Laravel test suite passed — 11 tests, 35 assertions.
- The Next.js BFF/login integration is newer than the last successful Web CI run and must pass its next build before being treated as verified.
- The admin login requires a provisioned user with `pages.view`; no default admin account/password is seeded.

## Not yet production-ready
- Next.js BFF/login integration still requires a successful CI run and live browser test against a running Laravel/PostgreSQL stack.
- No administrator/user/role management UI.
- No draft-copy mechanism for editing published pages; current policy deliberately locks non-draft content.
- No reusable sections, services, industries, projects, news, media upload, leads inbox, SEO manager or global settings APIs.
- No cross-module audit-event stream, scheduled publishing worker, cache revalidation pipeline or production deployment.
- No live PostgreSQL integration or browser E2E test has been run.

## Safety
- No production database was accessed or migrated.
- No ERP credentials or databases are used.
- Do not expose Sanctum bearer tokens to browser storage. Keep API origin and secrets server-side.
