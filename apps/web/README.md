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

Each route requests only its selected market/locale from Laravel. The localized home page includes a contact form that submits through the same-origin Next.js BFF.

## Admin
- Sign in at `/admin/login`.
- The admin dashboard requires an authenticated Laravel user with `pages.view` or `leads.view`.
- Page library and bilingual editor use the page API and permission-controlled workflow actions.
- Leads inbox is available to users with `leads.view`; status updates require `leads.manage`.
- Sanctum bearer tokens are held in an HttpOnly, SameSite=Lax cookie and are never placed in local storage.

Configure `API_BASE_URL` to the Laravel API origin reachable from the Next.js server. Keep it server-side in production. The public route uses `NEXT_PUBLIC_API_BASE_URL` for server-rendered content.

The root route remains a starter landing page. Navigation, services, projects, news, media, SEO and settings modules remain planned.
