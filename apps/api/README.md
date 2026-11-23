# API application

Backend target: Laravel 13 with PostgreSQL, exposed as a versioned REST API.

## Bootstrap
Use PHP and Composer compatible with Laravel 13, then from this directory run:

```bash
composer create-project laravel/laravel . "^13.0"
```

Configure the local database using the root `.env.example` values and Laravel's own `.env`. Do not commit environment files or production credentials.

## API conventions
- Prefix endpoints with `/api/v1`.
- Validate all input at the request boundary.
- Keep market and locale explicit in content-facing requests.
- Use policies for authorization; never rely on frontend-only access checks.
- Keep modules cohesive (content, markets, leads, services, settings).
- Add migrations and tests with each backend feature.

This directory is documentation-only until Laravel is bootstrapped.
