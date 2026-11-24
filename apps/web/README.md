# Web application

Next.js App Router frontend using TypeScript.

## Local development
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Public markets
Routes: `/sa/ar`, `/sa/en`, `/eg/ar`, `/eg/en`. Public pages request only the selected market and locale, render published CMS sections, use localized site settings and SEO metadata, apply active redirects, and include the contact form.

Set `API_BASE_URL` to the Laravel API origin reachable from the Next.js server. Keep it server-side in production. Public rendering uses `NEXT_PUBLIC_API_BASE_URL`.

## Administration
- Sign in at `/admin/login`.
- Page library, paired Arabic/English editor, SEO metadata, revisions and publishing workflow.
- Shared content managers for services, industries, projects and articles, including safe draft copies for published content.
- Bilingual navigation and footer editor.
- SEO redirect manager with 301/302 rules.
- Market/locale site settings.
- Leads inbox and status management.
- Media library with permission-protected upload and deletion.
- Users and role management with server-side permissions.
- Administrative activity log.
- Publishing workspace with page workflow actions, scheduling controls and revision history.
- Overview with live database metrics and scheduled publishing queue.

Sanctum tokens are kept server-side in an HttpOnly, SameSite=Lax cookie; the Next.js BFF proxies authenticated requests. Do not expose API tokens to browser local storage.

## Current boundary
The frontend and API are implemented and CI-verified, but no production deployment or live PostgreSQL provisioning has been performed. Scheduled publishing requires the Laravel scheduler to run in the target environment.
