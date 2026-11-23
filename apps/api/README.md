# NDS Technology API

Target runtime: Laravel 13 + PostgreSQL. This folder is currently a specification/bootstrap boundary; no Laravel runtime, database connection, migrations or API endpoints have been installed or executed yet.

## Bootstrap the Laravel application

Use PHP 8.3+ and Composer compatible with Laravel 13. Because this repository already contains this README, create the framework skeleton in a temporary directory, then copy its contents into this directory:

```bash
composer create-project laravel/laravel /tmp/nds-tech-api "^13.0" --no-interaction
cp -a /tmp/nds-tech-api/. .
```

Review the generated `.gitignore` before committing. Never copy `.env`, generated keys, credentials, vendor dependencies or runtime storage into Git.

## Configure local PostgreSQL

Use the root `.env.example` as the source for local database values and configure Laravel's `.env`:

```dotenv
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=nds_tech
DB_USERNAME=nds
DB_PASSWORD=change-me-locally
```

Then generate an application key and run local migrations only after reviewing them:

```bash
php artisan key:generate
php artisan migrate
```

## Engineering rules
- Prefix routes with `/api/v1`.
- Keep market and locale explicit in content-facing requests.
- Validate every request at the API boundary.
- Enforce access with Laravel policies; frontend visibility is not authorization.
- Use immutable revision snapshots and audit events for administrative mutations.
- Keep public content resolution separate from admin editing endpoints.
- Never connect this application to an NDS ERP database or reuse ERP credentials.

Read [API contract](../../docs/api-contract.md) and [logical data model](../../docs/data-model.md) before implementing domain migrations.
