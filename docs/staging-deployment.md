# Staging Deployment and Acceptance

This is an isolated deployment of the NDS Technology website/CMS. It must use its own host, database, volumes, credentials, media and backup location. It must never point to an NDS ERP database or reuse ERP credentials.

## Required GitHub Environment

Create a GitHub Environment named `staging` and configure:

| Name | Type | Purpose |
| --- | --- | --- |
| `STAGING_DEPLOY_HOST` | Secret | SSH hostname or IP of the staging server |
| `STAGING_DEPLOY_USER` | Secret | Dedicated non-root deploy user |
| `STAGING_SSH_PRIVATE_KEY` | Secret | Private key for that deploy user |
| `STAGING_KNOWN_HOSTS` | Secret | Pinned SSH host-key line(s), obtained and verified out of band |
| `STAGING_SUPER_ADMIN_EMAIL` | Secret | Existing staging Super Admin account for real browser login |
| `STAGING_SUPER_ADMIN_PASSWORD` | Secret | Password for that staging Super Admin |
| `STAGING_CONTENT_MANAGER_EMAIL` | Secret | Existing staging Content Manager account for permission testing |
| `STAGING_CONTENT_MANAGER_PASSWORD` | Secret | Password for that staging Content Manager |
| `STAGING_BASE_URL` | Variable | Public HTTPS origin of the staging website |

The workflow pins the deploy to a full commit SHA, uses strict SSH host-key checking, and expects a pre-provisioned checkout at `/opt/nds-tech-staging`. Do not disable host-key verification or use a shared production SSH key.

## Host provisioning (one-time, operator controlled)

1. Provision a supported Linux host with Docker Engine and the Docker Compose plugin. Create a dedicated deploy user with only the permissions needed to run this application stack.
2. Configure SSH key access and verify the host fingerprint independently before adding `STAGING_KNOWN_HOSTS`.
3. Clone this repository to `/opt/nds-tech-staging` and grant the deploy user ownership of the checkout.
4. Create `/opt/nds-tech-staging/.env` on the host (never commit it). Generate a unique Laravel key and a long random PostgreSQL password. Set:
   - `APP_ENV=staging`
   - `APP_DEBUG=false`
   - `APP_KEY` to a unique generated key
   - `POSTGRES_DB=nds_tech_staging`
   - `POSTGRES_USER=nds_staging`
   - `POSTGRES_PASSWORD` to a unique random secret
   - `NEXT_PUBLIC_SITE_URL` and `WEB_APP_ORIGIN` to the staging HTTPS origin
   - `API_PUBLIC_URL` to the staging API HTTPS origin
   - `SANCTUM_STATEFUL_DOMAINS` to the staging web hostname
   - Keep `WEB_BIND_IP=127.0.0.1` and `API_BIND_IP=127.0.0.1`
5. Ensure the staging API and web origins are routed through a TLS-terminating reverse proxy. Use a staging-only DNS name; do not point the production domain at this host during acceptance.
6. Create `/var/backups/nds-tech-staging`, owned by the deploy user and mode 0700. Ensure backups are copied/encrypted off-host according to the organisation's retention policy.
7. Add the four GitHub Environment secrets and the `STAGING_BASE_URL` variable.

The Compose stack has independent named volumes by project name. Run it from this checkout with the root `.env` file. Never share a Compose project name or volumes with production.

## Deploy

Run **Actions → Staging Deploy and Acceptance → Run workflow** against the desired commit. The workflow:
- Checks all required environment secrets and validates the full commit SHA.
- Connects with strict SSH host-key checking.
- Takes a database + media backup when the existing staging database/API are already running.
- Builds and starts PostgreSQL, API, web and scheduler.
- Applies reviewed migrations and seeds the role/permission catalogue (no admin account or password is created).
- Checks API health and all four market/locale routes plus the admin login route.
- Runs real Chromium browser acceptance tests against the public staging HTTPS origin.

The first deploy has no pre-existing application backup. Before first deployment, take a host-level snapshot or ensure the staging database and media volumes are empty and disposable.

## Acceptance gates before production

Do not launch production until all are true:
- Deployment commit SHA is recorded and matches the tested source.
- API and web are healthy; all four locale/market routes return the correct language and direction.
- Admin login page loads over HTTPS; a real Super Admin and least-privilege Content Manager account have been provisioned out of band and their real login/permission workflows have been tested.
- Create/edit/review/approve/publish, media upload, leads, user permissions, audit log, SEO redirects, and scheduled publishing have been exercised against staging data.
- Backup and restore have been rehearsed against an isolated staging target, and off-host backup retention is verified.
- TLS, DNS, security headers, logs, monitoring, alerting, rate limits and rollback procedure are reviewed.

The automated live-browser suite verifies all four public routes, signs in using the real Super Admin and Content Manager staging accounts, confirms dashboard access, and checks that the Content Manager cannot open user administration (including an expected HTTP 403 from the protected BFF endpoint). It still does not replace hands-on testing of every CMS workflow listed above.

## Rollback

Keep the last known-good source SHA and a verified pre-deploy backup. To roll back, dispatch the workflow with the previous full SHA, then apply the documented database rollback/restore plan only after confirming migration compatibility. Do not restore a production backup into staging or staging data into production.
