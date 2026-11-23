# Web application

Next.js App Router frontend using TypeScript.

## Local development
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Market and locale routes
- `/sa/ar`
- `/sa/en`
- `/eg/ar`
- `/eg/en`

The public home page resolves its content from Laravel for the selected market and locale only. Published services, industries, projects and articles are loaded from their matching public endpoints. The contact form submits through the same-origin BFF.

## Admin
- Sign in at `/admin/login`.
- The dashboard requires an authenticated user with at least one module permission.
- Page library and bilingual editor use the page API and workflow actions.
- Services, industries, projects and news use a shared bilingual content manager.
- Leads inbox is available to users with `leads.view`; status updates require `leads.manage`.
- Sanctum bearer tokens stay in an HttpOnly, SameSite=Lax cookie.

Configure `API_BASE_URL` to the Laravel API origin reachable from the Next.js server. Keep it server-side in production. The public route uses `NEXT_PUBLIC_API_BASE_URL` for server-rendered content.

Navigation, media, SEO, users/roles and global settings remain planned.
