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
