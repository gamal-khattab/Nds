# NDS Technology API Contract

Status: the current Laravel 13 API implements public market/locale content delivery, authentication, CMS administration, content collections, media, leads, redirects, site settings, users/roles, audit activity and scheduled publishing. Production deployment and environment-specific security acceptance remain separate tasks.

## API boundary

- Base path: `/api/v1`.
- JSON request/response bodies use UTF-8.
- Market is `sa` or `eg`; locale is `ar` or `en`.
- Public content reads require both market and locale and return only the requested translation.
- Missing translations and unpublished/future-scheduled records return 404; no automatic language fallback is allowed.
- Admin endpoints require Sanctum authentication and server-side permission checks through Laravel policies or explicit permission gates.
- Validation errors use HTTP 422; unauthenticated requests use 401; forbidden actions use 403; missing resources use 404; invalid workflow transitions use 409.

## Public endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API health |
| GET | `/public/site?market=sa&locale=ar` | Published localized home page, site settings, navigation and authored body content |
| GET | `/public/pages/{slug}?market=sa&locale=ar` | Published custom CMS page by slug |
| GET | `/public/{collection}?market=sa&locale=ar` | Published collection: services, industries, projects or articles |
| GET | `/public/{collection}/{slug}?market=sa&locale=ar` | Published localized collection detail |
| GET | `/public/site-settings?market=sa&locale=ar` | Public market/locale settings |
| GET | `/public/sitemap` | Published localized page and content paths |
| GET | `/public/redirect?path=/sa/ar/old` | Active redirect lookup |
| POST | `/public/contact` | Consent-validated, rate-limited contact inquiry |

The public sitemap omits drafts, archived records and content whose scheduled publication time is still in the future. The web application turns the returned paths into absolute sitemap URLs using `NEXT_PUBLIC_SITE_URL`.

## Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Rate-limited login and Sanctum token issuance |
| GET | `/auth/me` | Current user, roles and permission slugs |
| POST | `/auth/logout` | Revoke the current access token |

The Next.js BFF stores the token in an HttpOnly, SameSite=Lax cookie and forwards authenticated requests server-side. Browser JavaScript must not receive or persist bearer tokens.

## CMS pages

All routes below require authentication.

| Method | Endpoint | Permission / behavior |
|---|---|---|
| GET | `/admin/pages` | `pages.view`; market/status/search filters |
| POST | `/admin/pages` | `pages.create`; creates a draft and immutable revision |
| GET | `/admin/pages/{id}` | `pages.view`; page, translations and revisions |
| PATCH | `/admin/pages/{id}` | `pages.update`; draft records only |
| POST | `/admin/pages/{id}/create-draft` | `pages.create`; copy a published page into an independent draft |
| POST | `/admin/pages/{id}/submit-review` | `pages.submit_review`; draft → in_review |
| POST | `/admin/pages/{id}/approve` | `pages.approve`; in_review → approved |
| POST | `/admin/pages/{id}/publish` | `pages.publish`; approved → published |
| POST | `/admin/pages/{id}/schedule` | `pages.publish`; schedule an approved page |
| POST | `/admin/pages/{id}/archive` | `pages.archive`; archive a page |
| GET | `/admin/pages/{id}/revisions` | `pages.view`; immutable revision snapshots |
| POST | `/admin/pages/{id}/revisions/{revision}/restore` | `pages.view` + `pages.create`; create a new draft from a revision without modifying the live page |

## Content collections

The `kind` parameter is one of `service`, `industry`, `project` or `article`.

| Method | Endpoint | Permission / behavior |
|---|---|---|
| GET | `/admin/content?kind=service` | `content.view`; filtered collection listing |
| POST | `/admin/content` | `content.create`; create bilingual draft |
| GET | `/admin/content/{id}` | `content.view`; entry, translations and revisions |
| PATCH | `/admin/content/{id}` | `content.update`; draft records only |
| POST | `/admin/content/{id}/create-draft` | `content.create`; copy published content into a new draft |
| POST | `/admin/content/{id}/submit-review` | `content.submit_review` |
| POST | `/admin/content/{id}/approve` | `content.approve` |
| POST | `/admin/content/{id}/publish` | `content.publish` |
| POST | `/admin/content/{id}/schedule` | `content.publish`; schedule approved content |
| GET | `/admin/content/{id}/revisions` | `content.view`; immutable snapshots and revision authors |
| POST | `/admin/content/{id}/revisions/{revision}/restore` | `content.view` + `content.create`; create a new draft from a revision |

Page and content revision restoration validates that the selected revision belongs to the requested source record. It never overwrites the current published record; the restored draft must pass review, approval and publishing.

## Other administration endpoints

| Method | Endpoint | Permission / behavior |
|---|---|---|
| GET | `/admin/dashboard/overview` | Permission-scoped live metrics |
| GET | `/admin/activity` | `activity.view`; audit activity |
| GET / PUT | `/admin/settings` | `settings.view` / `settings.manage`; market+locale settings |
| GET / POST / PATCH / DELETE | `/admin/redirects` and `/admin/redirects/{id}` | `seo.view` / `seo.manage`; validated 301/302 rules |
| GET / POST / DELETE | `/admin/media` and `/admin/media/{id}` | `media.view`, `media.upload`, `media.delete` |
| GET / POST / PATCH | `/admin/users` and `/admin/users/{id}` | `users.view/create/update`; role assignment additionally requires `users.assign_roles` |
| GET | `/admin/roles` | `users.view`; role and permission catalogue |
| GET / PATCH | `/admin/leads` and `/admin/leads/{id}` | `leads.view` / `leads.manage` |

Media upload currently accepts JPEG, PNG, WebP and PDF up to 10 MB. SVG and executable file types are not accepted. Upload metadata includes a generated storage path, SHA-256 checksum and image dimensions when applicable.

## Bilingual content payload

Admin page and content writes carry Arabic and English values together. Translation records support title, summary, structured body, SEO title and SEO description. The editor exposes paired Arabic/English body fields. Drafts may be incomplete, but publishing requires a title and summary for both supported locales.

```json
{
  "slug": "digital-transformation",
  "kind": "service",
  "market_scope": ["sa", "eg"],
  "translations": {
    "ar": {
      "title": "حلول التحول الرقمي",
      "summary": "حلول تقنية تدعم نمو المؤسسات.",
      "body": { "content": "تفاصيل الخدمة باللغة العربية." }
    },
    "en": {
      "title": "Digital transformation solutions",
      "summary": "Technology solutions that support business growth.",
      "body": { "content": "Detailed service content in English." }
    }
  }
}
```

## Publishing invariants

1. Each admin operation requires its matching server-side permission.
2. Only draft pages/content entries can be edited in place.
3. Publishing requires both Arabic and English titles and summaries.
4. Draft, review and future-scheduled content is not returned by public endpoints.
5. Content changes and workflow transitions create immutable revision snapshots.
6. A scheduled item becomes public only after the scheduler promotes it.
7. Replacing published content archives the previous record while preserving the public slug on the newly published draft.
8. Revision restoration creates a separate draft and leaves the live version unchanged.

## Remaining work before production

- Advanced SEO controls such as custom canonical URLs, per-record index/follow directives, structured data and Open Graph authoring.
- Secure expiring preview links for unpublished content.
- Broader browser E2E coverage for the complete approval/publish/schedule/restore lifecycle and permission boundaries.
- Production reverse proxy/TLS, domain, environment secrets, database provisioning, first-super-admin provisioning and monitoring.
- Live backup/restore drill and off-host encrypted backup retention.
- Deployment-specific security review, rate-limit tuning and operational acceptance.

## Data and environment safety

- The application database is independent of every NDS ERP environment.
- No ERP credentials, ERP data or production ERP connectivity belongs in this repository.
- CI uses ephemeral SQLite and PostgreSQL databases; it does not migrate or write to production.
- Review and explicitly apply migrations in the target environment. Container startup does not run migrations or seeders automatically.
