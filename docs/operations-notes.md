# Operations and feature notes

Notes added with this branch. Compose commands run from the repository root.

## Home page
Interactive bilingual home page (canvas globe, solution cards, industry explorer, project journey, ERP demo with fictional data), with reduced-motion support and no extra animation libraries.

Public pages support light and dark themes: the system preference is followed until the visitor chooses one, which is stored in the browser.

On screens up to 900px a bottom navigation bar replaces the header menu. Static home content lives in `apps/web/src/app/[market]/[locale]/home-content.ts`; impact figures stay hidden until `impact.approved` is set to `true`.

- Featured images for services, industries, projects and articles. An image used by content that is not archived cannot be deleted. Image links use `API_PUBLIC_URL`, so it must be reachable by visitors.
- Optional structured sections for service, industry and case-study pages (see `apps/web/src/lib/content-sections.ts`); empty sections are not shown.
1. Seed roles and permissions (no admin user is created): `docker compose --env-file .env -f infra/docker-compose.yml exec api php artisan db:seed --force`. Run it again after every upgrade so new permissions are registered.
2. Create the first super-admin once: `docker compose --env-file .env -f infra/docker-compose.yml exec api php artisan nds:create-super-admin you@example.com`.

To be emailed about new website inquiries, set `LEAD_NOTIFICATION_EMAIL` and the `MAIL_*` SMTP values in `.env`. Inquiries are saved even when mail is not configured or fails.

`bash ops/stack-smoke.sh` runs the whole stack end to end (it deletes its volumes afterwards, so use a disposable machine; CI runs it on every pull request).

Administrators turn on two-step verification from the dashboard (أمان الحساب). If the only super-admin loses the authenticator and the recovery codes, run `docker compose --env-file .env -f infra/docker-compose.yml exec api php artisan nds:reset-mfa you@example.com`. Two-step secrets are encrypted with `APP_KEY`, so keep it backed up and unchanged.

Accounts can be limited to one market. A limited account only reads records of its market, changes records that belong to it alone, and cannot manage users, redirects, media deletion or the activity log.

Rate limits use the client address reported by proxies on private networks. If a CDN such as Cloudflare sits in front of Caddy, configure Caddy `trusted_proxies` for it so visitors are not grouped by CDN address.
