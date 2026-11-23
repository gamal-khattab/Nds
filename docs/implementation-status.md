# Implementation Status

Last updated: 2026-11-23

## Repository baseline
- Repository: `moh222salah/nds-tech`
- Branch: `main`
- Architecture: Next.js App Router + TypeScript, Laravel 13 REST API, PostgreSQL.
- This project is independent from all NDS ERP environments and databases.

## Delivered
- Public Next.js starter and market/locale routes: `/sa/ar`, `/sa/en`, `/eg/ar`, `/eg/en`.
- Locale middleware sets document `lang` and `dir`; public content requests one locale only and never silently falls back.
- Responsive bilingual admin UI prototype with Arabic/English fields on the same screen.
- Laravel 13 API, PostgreSQL configuration, Sanctum token authentication and health endpoint.
- Public home content endpoint scoped by market and locale.
- CMS schema for pages, translations and immutable revisions.
- Role/permission tables, Eloquent relations, seeded role catalogue and server-side PagePolicy.
- Page APIs for listing, creation, draft editing, review, approval, publishing, archiving and revision history.
- Publishing validates both Arabic and English titles/summaries; non-draft content cannot be edited in place.
- Next.js login page, HttpOnly session cookie, server-side API proxy and protected dashboard route.
- Dashboard draft saving is connected to the page API.
- Dashboard workflow controls are connected for submit-review, approve and publish, subject to the current user's permissions.
- GitHub Actions CI for web and API.

## Verified
- Web CI for commit `77df5a6fbdbda56f54e03625c369e636284b1327`: TypeScript and Next.js production build passed.
- API CI for commit `f4fcad53cf26b39e6e51f6f3c7ece51c6b790f6f`: 11 tests passed (35 assertions).
- Web and API CI for commit `69cc383005a5ae0119a81a334a7b2bb12f7d2f77`: Web TypeScript/build passed; API suite passed.
- Workflow action buttons and latest UI changes are newer than the above CI run and require a fresh Web CI pass.

## Not yet production-complete
- No administrator account is seeded; role catalogue only. A named admin must be provisioned securely and assigned a role.
- No UI for browsing/selecting existing pages yet; current editor creates and updates the current draft in-session.
- No draft-copy mechanism for changing published content; current policy locks non-draft content.
- No user/role administration UI.
- No reusable sections, navigation editor, services, industries, projects, news, media upload, leads inbox, SEO manager or global settings APIs.
- No scheduled publishing worker, cache revalidation pipeline or cross-module audit-event stream.
- No live PostgreSQL deployment, browser E2E test or production deployment has been run.

## Safety
- No production database was accessed or migrated.
- No ERP credentials or databases are used.
- Keep Sanctum tokens in HttpOnly cookies via the Next.js BFF; do not expose them to browser storage.
