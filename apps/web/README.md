# Web application

Next.js App Router frontend using TypeScript.

## Local development
```bash
npm install
npm run dev
```

Open http://localhost:3000.

The root page remains a temporary starter landing page. Market/locale routes are available at `/sa/ar`, `/sa/en`, `/eg/ar` and `/eg/en`. Each route requests only its selected locale from the public Laravel API (`NEXT_PUBLIC_API_BASE_URL`); until that API is running, the route shows an explicit unavailable state rather than substituting another language.

The API response shape and endpoint are defined in `../../docs/api-contract.md`. The Laravel API is not bootstrapped yet, so these routes are ready for integration but do not currently display CMS content.

## Admin authentication and API proxy

- Admin sign-in is available at `/admin/login`.
- The Laravel Sanctum bearer token is stored in an HttpOnly, SameSite=Lax cookie by a Next.js Route Handler; it is not returned to browser JavaScript or placed in local storage.
- Authenticated page operations are proxied through same-origin Next.js routes under `/api/admin/pages`.
- Set `API_BASE_URL` to the API origin reachable from the Next.js server. Keep it server-side in production; the browser must never call Laravel with a bearer token directly.
- An account must have the `pages.view` permission to open the dashboard. Page writes require the corresponding page permission.
