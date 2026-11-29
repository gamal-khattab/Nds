# NDS Technology

Corporate website and content-management platform for **NDS Technology**, serving Saudi Arabia and Egypt in Arabic and English through a unified bilingual administration dashboard.

## Technology
- Web: Next.js App Router + TypeScript
- API: Laravel 13 REST API
- Database: PostgreSQL
- Local infrastructure: Docker Compose
- Authentication: Laravel Sanctum with a Next.js server-side BFF and HttpOnly session cookie

## Market and locale routing
- `/sa/ar` — Saudi Arabia, Arabic
- `/sa/en` — Saudi Arabia, English
- `/eg/ar` — Egypt, Arabic
- `/eg/en` — Egypt, English

Market and locale are separate dimensions. The public website renders only the selected locale. Editors manage Arabic and English together in paired fields, with independent market/locale settings. Missing translations are not silently replaced with another language.

## Home page
Interactive bilingual home page (canvas globe, solution cards, industry explorer, project journey, ERP demo with fictional data), with reduced-motion support and no extra animation libraries.

Public pages support light and dark themes: the system preference is followed until the visitor chooses one, which is stored in the browser.

On screens up to 900px a bottom navigation bar replaces the header menu. Static home content lives in `apps/web/src/app/[market]/[locale]/home-content.ts`; impact figures stay hidden until `impact.approved` is set to `true`.

## Administration dashboard
The administration platform includes:
- Page management with bilingual editing, previews, revisions, review, approval, publishing and safe draft-copy promotion.
- Shared content managers for services, industries, projects and articles, including draft-copy promotion.
- Bilingual navigation and footer editor.
- Page SEO title/description fields, redirect management, localized sitemap for published home and content-detail URLs, and robots policy.
- Media library with protected upload, localized metadata and deletion.
- Featured images for services, industries, projects and articles. An image used by content that is not archived cannot be deleted. Image links use `API_PUBLIC_URL`, so it must be reachable by visitors.
- Optional structured sections for service, industry and case-study pages (see `apps/web/src/lib/content-sections.ts`); empty sections are not shown.
- Contact leads inbox and status management.
- User directory, role assignment and server-side permission enforcement.
- Market-specific and locale-specific site settings.
- Audit activity log and live dashboard metrics.
- Scheduled publishing for pages and content, driven by the Laravel scheduler.

See [Dashboard product requirements](docs/admin-dashboard.md) and [implementation status](docs/implementation-status.md).

## Repository layout
```
apps/
  web/       Next.js public website, dashboard and BFF
  api/       Laravel 13 REST API
infra/       Local development services
docs/        Architecture, API contract and engineering decisions
```

## Docker deployment baseline

Compose builds PostgreSQL, the Laravel API (Apache), the Next.js standalone web application and a dedicated Laravel scheduler. Uploaded media, framework state, logs and PostgreSQL data use persistent named volumes. Migrations are never run automatically during container startup.

1. Copy `.env.example` to `.env`.
2. Generate a unique Laravel key: `php -r 'echo "base64:".base64_encode(random_bytes(32)).PHP_EOL;'` and set `APP_KEY`.
3. Set a long random `POSTGRES_PASSWORD` and update public origins for your environment.
4. Validate: `docker compose --env-file .env -f infra/docker-compose.yml config`.
5. Build and start: `docker compose --env-file .env -f infra/docker-compose.yml up -d --build`.
6. Review and apply migrations explicitly: `docker compose --env-file .env -f infra/docker-compose.yml exec api php artisan migrate --force`.
7. Seed roles and permissions (no admin user is created): `docker compose --env-file .env -f infra/docker-compose.yml exec api php artisan db:seed --force`. Run it again after every upgrade so new permissions are registered.
8. Create the first super-admin once: `docker compose --env-file .env -f infra/docker-compose.yml exec api php artisan nds:create-super-admin you@example.com`.

To be emailed about new website inquiries, set `LEAD_NOTIFICATION_EMAIL` and the `MAIL_*` SMTP values in `.env`. Inquiries are saved even when mail is not configured or fails.

`bash ops/stack-smoke.sh` runs the whole stack end to end (it deletes its volumes afterwards, so use a disposable machine; CI runs it on every pull request).

Administrators turn on two-step verification from the dashboard (أمان الحساب). If the only super-admin loses the authenticator and the recovery codes, run `docker compose --env-file .env -f infra/docker-compose.yml exec api php artisan nds:reset-mfa you@example.com`. Two-step secrets are encrypted with `APP_KEY`, so keep it backed up and unchanged.

Accounts can be limited to one market. A limited account only reads records of its market, changes records that belong to it alone, and cannot manage users, redirects, media deletion or the activity log.

Rate limits use the client address reported by proxies on private networks. If a CDN such as Cloudflare sits in front of Caddy, configure Caddy `trusted_proxies` for it so visitors are not grouped by CDN address.

The stack binds web on `127.0.0.1:3000` and API on `127.0.0.1:8000` by default so public traffic must pass through a reverse proxy. Set `WEB_BIND_IP` or `API_BIND_IP` only when a separately firewalled proxy/load balancer needs a different interface. Configure HTTPS, domain routing, request-size limits and HSTS at the TLS-terminating proxy. A host-level Caddy template is provided at [infra/Caddyfile.example](infra/Caddyfile.example); set `SITE_DOMAIN` and `API_DOMAIN` before using it. Docker commands explicitly load the root `.env` file because the Compose file lives under `infra/`. Do not expose PostgreSQL publicly. Keep `.env` outside version control.

## Backup and restore

Create a timestamped PostgreSQL + uploaded-media archive and SHA-256 sidecar:

```bash
BACKUP_DIR=/secure/backup/path bash ops/backup.sh
```

Restore requires both Compose services (`postgres` and `api`) to be running, the archive's matching `.sha256` sidecar, and an explicit destructive confirmation:

```bash
bash ops/restore.sh /secure/backup/path/nds-tech-<timestamp>.tar.gz --confirm
```

The default restore replaces objects in the configured `POSTGRES_DB` and the contents of `storage/app/public`. For a rehearsal, create an empty target database first and direct media to an isolated subdirectory:

```bash
RESTORE_DATABASE=nds_restore \
RESTORE_MEDIA_PATH=/var/www/html/storage/app/restore-drill \
bash ops/restore.sh /secure/backup/path/nds-tech-<timestamp>.tar.gz --confirm
```

This operation is destructive in the selected targets. Verify the archive and target before confirming, retain encrypted off-host backups, and rehearse against staging before any production restore. GitHub Actions run `45651798578` verified the backup and restore command against isolated PostgreSQL and media containers; no production data was involved.

For local source development, follow [apps/api/README.md](apps/api/README.md) and run the Next.js dev server from `apps/web`.

For scheduled publishing locally, run `php artisan schedule:work` in the API directory.

## Verification and deployment status
- GitHub Actions verifies Laravel feature/unit tests on ephemeral SQLite and PostgreSQL 17, plus the Next.js TypeScript/production build and Playwright browser tests.
- Latest verified API run `45650990866`: **62 tests and 224 assertions** passed on both SQLite and PostgreSQL 17.
- Web CI run `45651938032`: TypeScript check, Next.js production build and **23/23 Playwright browser tests passed**, including full page review/approval/publish and scheduling browser flows.
- Docker Build CI run `45651938048`: Compose validation, Laravel API image build and Next.js standalone image build all passed.
- Web security headers are configured; Compose web/API ports bind to loopback by default.
- No production deployment, live browser acceptance test, production domain/TLS, secrets, backups or scheduler cron has been provisioned yet.
- The first Super Admin must be provisioned through a controlled deployment process; no default administrator or password is seeded.

The API and database are intentionally separate from every NDS ERP environment. Never place ERP credentials, production data, or secrets in this repository.
