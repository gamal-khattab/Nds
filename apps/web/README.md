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

Each route requests only its selected market/locale from the Laravel API. Until a published page translation exists, the route displays an explicit unavailable state rather than substituting another language.

## Admin
- Sign in at `/admin/login`.
- The admin dashboard requires an authenticated Laravel user with `pages.view`.
- The Arabic/English editor saves drafts through the same-origin Next.js BFF.
- Workflow actions are permission-gated in the UI and re-authorized by Laravel policies.
- Sanctum bearer tokens are held in an HttpOnly, SameSite=Lax cookie. Never place them in local storage or expose them to browser JavaScript.

Configure `API_BASE_URL` to the Laravel API origin reachable from the Next.js server. Keep this server-side in production. The public route also uses `NEXT_PUBLIC_API_BASE_URL` for its server-rendered content fetch.

The root route remains a starter landing page. Other admin navigation areas are placeholders until their domain APIs and screens are implemented.
