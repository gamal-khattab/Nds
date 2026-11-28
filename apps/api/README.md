# NDS Technology API

Laravel 13 REST API for the NDS Technology corporate website and administration platform.

## Docker runtime

Compose builds this API as an Apache/PHP 8.3 image and runs Laravel's scheduler as a separate process. The container entrypoint does not run migrations or seeders. See the root deployment guide before using Compose.

## Local setup

From the repository root:

```bash
docker compose -f infra/docker-compose.yml up -d postgres
cd apps/api
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan test
php artisan serve --host=0.0.0.0 --port=8000
```

Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api` in the web app environment.

## Initial endpoints

- `GET /api/v1/health` — service health.
- `GET /api/v1/public/site?market=sa&locale=ar` — published home content for exactly one market and locale.
- `GET /api/v1/public/pages/{slug}?market=sa&locale=ar` — published custom CMS page.
- `GET /api/v1/public/{services|industries|projects|articles}?market=sa&locale=ar` — published collection and localized detail endpoints.
- `GET /api/v1/public/sitemap` — localized paths for published home pages and published service, industry, project and article details; drafts and future-scheduled content are excluded.
- `POST /api/v1/auth/login` — issue a Sanctum personal access token.
- `GET /api/v1/auth/me` — authenticated user profile.
- `POST /api/v1/auth/mfa/setup|confirm|disable` — two-step verification (TOTP). When it is on, `login` also needs `otp` (authenticator or recovery code). `PATCH /api/v1/admin/users/{id}` accepts `reset_mfa: true` and `markets` (`["sa"]`, `["eg"]` or `null` for all).
- `POST /api/v1/auth/logout` — revoke the current token.
- `GET /api/v1/admin/users` and `GET /api/v1/admin/roles` — permission-protected user and role directory.
- `POST /api/v1/admin/users` — create an administrator with a temporary password (minimum 14 characters) and assigned role IDs.
- `PATCH /api/v1/admin/users/{id}` — update an administrator and/or synchronize assigned roles. `is_active: false` disables an account and revokes its tokens. Only a super-admin can modify a super-admin account. The last super-admin cannot be demoted; a super-admin cannot remove their own super-admin access.
- `GET /api/v1/admin/pages` and `POST /api/v1/admin/pages` — permission-protected page listing and draft creation.
- `GET/PATCH /api/v1/admin/pages/{id}` — read/update draft pages.
- `POST /api/v1/admin/pages/{id}/submit-review|approve|publish|archive` — controlled workflow transitions.
- `POST /api/v1/admin/{pages|content}/{id}/archive|unarchive|return-to-draft|unschedule` — reverse workflow transitions.
- `GET /api/v1/admin/pages/{id}/revisions` — immutable page revision history.
- `POST /api/v1/admin/pages/{id}/revisions/{revision}/restore` — create a new draft from a page revision without changing the live page.
- `GET /api/v1/admin/content/{id}/revisions` and `POST /api/v1/admin/content/{id}/revisions/{revision}/restore` — inspect and safely restore content-entry revisions as drafts.

The database seeder creates the initial role and permission catalogue but no administrator account. Create the first super-admin with `php artisan nds:create-super-admin you@example.com` (under Compose: `docker compose -f infra/docker-compose.yml exec api php artisan nds:create-super-admin you@example.com`). Do not expose the token response to browser local storage; the Next.js server-side/BFF integration must protect it before enabling the admin UI in production.

## User and role administration

Run `php artisan db:seed` after migrations to create the standard roles and permission catalog. The seeder does not create a login account. Provision the first super-admin from a trusted terminal with `php artisan nds:create-super-admin`, and then use the authenticated user administration API. Never publish bootstrap credentials or seed a known administrator password.

## Important boundaries

- PostgreSQL is application-owned and separate from every NDS ERP database.
- Public content reads require both `market` and `locale`; missing translations return 404 and are never silently substituted.
- Authentication, role/permission policies, page/content workflows, and protected administration endpoints are implemented as the current application foundation. They still require deployment-specific security review and browser acceptance testing before production use.
- Review migrations before applying them to any shared or production database.

## Provisioning the first administrator

The seeder creates roles and permissions only; it never creates a default user or password. After running `php artisan db:seed`, create a named user through a controlled operator-only process and assign the `super-admin` role. Never commit or reuse a bootstrap password. The dashboard checks `pages.view` on the server before rendering.

## Contact inquiries

- Public submissions: `POST /api/v1/public/contact`.
- Admin inbox: `GET /api/v1/admin/leads` requires `leads.view`.
- Status/assignment updates: `PATCH /api/v1/admin/leads/{id}` requires `leads.manage`.
- The public endpoint requires explicit consent, validates market/locale, rate-limits requests and uses a honeypot field. Raw IP addresses are not stored.
- Run `php artisan db:seed` to add the `leads-manager` role and its permissions. No user is created automatically.

## Content collections

- Admin list/create: `GET/POST /api/v1/admin/content` (include `kind=service|industry|project|article` for listing).
- Admin read/update: `GET/PATCH /api/v1/admin/content/{id}`.
- Workflow: `POST /api/v1/admin/content/{id}/submit-review|approve|publish`.
- Public reads: `GET /api/v1/public/services|industries|projects|articles?market=sa&locale=ar`.
- Content permissions are seeded under `content.view/create/update/submit_review/approve/publish`.
- Content drafts are editable only before review; publishing requires both Arabic and English titles and summaries.

## Media library

- Run `php artisan storage:link` after local setup to expose the public media disk.
- `GET /api/v1/admin/media` requires `media.view`.
- `POST /api/v1/admin/media` requires `media.upload`; accepted types are JPEG, PNG, WebP and PDF, maximum 10MB.
- `DELETE /api/v1/admin/media/{id}` requires `media.delete`.
- Original file names are metadata only; storage uses generated names. A SHA-256 checksum and image dimensions are stored. SVG and executable file types are not accepted.


## Scheduled publishing

Approved pages and content entries can be scheduled with an explicit future timestamp. The Laravel scheduler runs `nds:publish-scheduled` every minute, promotes due records transactionally, records a revision and writes an audit event.

For local development, run:

```bash
php artisan schedule:work
```

In production, configure the host scheduler to invoke Laravel once per minute:

```cron
* * * * * cd /path/to/apps/api && php artisan schedule:run >> /dev/null 2>&1
```

The production cron entry, timezone, and process monitoring must be configured as part of deployment; they are not provisioned by GitHub CI.
