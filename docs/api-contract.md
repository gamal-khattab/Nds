# NDS Technology API Contract

Status: Laravel 13 API foundation and page-management workflow are implemented; other modules remain planned.

## API boundary
- Base path: `/api/v1`.
- JSON request/response bodies use UTF-8.
- Market is `sa` or `eg`; locale is `ar` or `en`.
- Public content reads require both market and locale.
- Public endpoints return only the requested locale. Missing translations return 404; no automatic language fallback is allowed.
- Admin endpoints require a valid Sanctum bearer token and Laravel policy authorization.
- Validation errors use HTTP 422; unauthenticated requests use 401; forbidden actions use 403; missing resources use 404; invalid workflow transitions use 409.

## Implemented public endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API service health |
| GET | `/public/site?market=sa&locale=ar` | Published home page for one market and locale |
| GET | `/public/services?market=sa&locale=ar` | Published services |
| GET | `/public/industries?market=sa&locale=ar` | Published industries |
| GET | `/public/projects?market=sa&locale=en` | Published projects/case studies |
| GET | `/public/articles?market=eg&locale=ar` | Published articles and news |
| POST | `/public/contact` | Validated public inquiry; rate-limited and consent-required |

## Implemented authentication endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Rate-limited login and Sanctum token issuance |
| GET | `/auth/me` | Current user, roles and permission slugs |
| POST | `/auth/logout` | Revoke the current access token |

The Next.js BFF stores the token in an HttpOnly cookie and proxies requests server-side. Do not expose bearer tokens to browser JavaScript or local storage.

## Implemented page-management endpoints

All require authentication. Page operations are authorized by `PagePolicy` using role-permission assignments.

| Method | Endpoint | Required permission / behavior |
|---|---|---|
| GET | `/admin/pages` | `pages.view`; filters by market/status/search |
| POST | `/admin/pages` | `pages.create`; creates a draft and first revision |
| GET | `/admin/pages/{id}` | `pages.view`; page and translations |
| PATCH | `/admin/pages/{id}` | `pages.update`; draft pages only |
| POST | `/admin/pages/{id}/submit-review` | `pages.submit_review`; draft → in_review |
| POST | `/admin/pages/{id}/approve` | `pages.approve`; in_review → approved |
| POST | `/admin/pages/{id}/publish` | `pages.publish`; approved → published |
| POST | `/admin/pages/{id}/archive` | `pages.archive`; archive a page |
| GET | `/admin/pages/{id}/revisions` | `pages.view`; immutable revision snapshots |
| GET | `/admin/content?kind=service` | `content.view`; list services, industries, projects or articles |
| POST | `/admin/content` | `content.create`; create a bilingual draft |
| GET/PATCH | `/admin/content/{id}` | `content.view/update`; read/update a draft |
| POST | `/admin/content/{id}/submit-review` | `content.submit_review`; submit draft |
| POST | `/admin/content/{id}/approve` | `content.approve`; approve draft |
| POST | `/admin/content/{id}/publish` | `content.publish`; publish approved entry |
| GET | `/admin/media` | `media.view`; list stored media and localized alt text |
| POST | `/admin/media` | `media.upload`; upload a validated image or PDF |
| DELETE | `/admin/media/{id}` | `media.delete`; remove asset and stored file |
| GET | `/admin/leads` | `leads.view`; filter/search contact inquiries |
| PATCH | `/admin/leads/{id}` | `leads.manage`; update status and assignment |

## Bilingual content payload

Admin page writes carry Arabic and English translations together. Drafts may be incomplete, but publication requires both a non-empty title and summary in both locales.

```json
{
  "slug": "digital-transformation",
  "type": "page",
  "market_scope": ["sa", "eg"],
  "translations": {
    "ar": {
      "title": "حلول التحول الرقمي",
      "summary": "حلول تقنية تدعم نمو المؤسسات.",
      "body": {}
    },
    "en": {
      "title": "Digital transformation solutions",
      "summary": "Technology solutions that support business growth.",
      "body": {}
    }
  }
}
```

The public resolver selects exactly one translation using the requested locale. The current home endpoint reads the page with slug `home`.

## Publishing invariants
1. Each operation requires its matching server-side permission.
2. Only draft pages can be edited in place; approved/published content is locked.
3. A page cannot be published until both Arabic and English title/summary values are complete.
4. Draft and review content never appears on public endpoints.
5. Page changes and workflow transitions create immutable revision snapshots.
6. Scheduled publishing, cache revalidation and cross-module audit events are not implemented yet.

## Planned API modules
- Reusable sections and navigation.
- Services, industries, projects/case studies, news and articles.
- Media uploads and localized alt text.
- Contact forms and leads.
- SEO metadata, redirects and sitemap.
- User/role/permission administration.
- Global and market-specific settings.
- Scheduled publishing and cross-module audit log.

## Security requirements
- Enforce authorization through Laravel policies/gates on every admin request.
- Rate-limit authentication and public contact submissions.
- Validate uploads and store them outside the executable application path.
- Never expose private leads, users, drafts or audit details publicly.
- Keep credentials in environment variables and deployment secret management.
