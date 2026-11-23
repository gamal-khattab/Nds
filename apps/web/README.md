# Web application

Next.js App Router frontend using TypeScript.

## Local development
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Public markets
Routes: `/sa/ar`, `/sa/en`, `/eg/ar`, `/eg/en`. Public pages request only the selected locale, render published CMS sections and include the contact form.

## Admin
- Sign in at `/admin/login`.
- Page library, bilingual editor and publishing workflow.
- Shared content managers for services, industries, projects and news.
- Leads inbox with status management.
- Media library with permission-protected upload and deletion.
- Sanctum tokens remain in an HttpOnly, SameSite=Lax cookie; the Next.js BFF proxies authenticated requests.

Set `API_BASE_URL` to the Laravel API origin reachable from the Next.js server. Keep it server-side in production. Public rendering uses `NEXT_PUBLIC_API_BASE_URL`.

Navigation, SEO, users/roles and global settings remain planned.
