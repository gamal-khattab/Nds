# NDS Technology API Contract

Status: implementation contract; Laravel runtime is not bootstrapped yet.

## API boundary
- Base path: `/api/v1`.
- JSON request/response bodies use UTF-8.
- Market is one of `sa` or `eg`; locale is one of `ar` or `en`.
- Content reads must resolve both market and locale explicitly.
- Public endpoints return only the requested locale. Never return both translations in a public page response.
- Admin endpoints require an authenticated user and server-side authorization policy.
- Validation errors use HTTP 422; unauthenticated requests use 401; forbidden actions use 403; missing resources use 404; conflicts use 409.

## Public endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API service health |
| GET | `/public/site?market=sa&locale=ar` | Public site settings for one market and locale |
| GET | `/public/pages/{slug}?market=sa&locale=ar` | Published page resolved to one locale |
| GET | `/public/services?market=sa&locale=en` | Published services |
| GET | `/public/industries?market=eg&locale=ar` | Published industries |
| GET | `/public/projects?market=sa&locale=en` | Published case studies |
| GET | `/public/articles?market=eg&locale=ar` | Published news and articles |
| POST | `/public/contact` | Validated public inquiry submission |

## Admin endpoints
All endpoints below require a valid Sanctum bearer token. Page operations are authorized through Laravel PagePolicy and role-permission assignments. Current implementation creates immutable page revision snapshots; a general audit-event stream is still pending. Editing is restricted to draft pages so approved/published content cannot be silently modified.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Issue a Sanctum access token (rate limited) |
| GET | `/auth/me` | Current user, roles and permission slugs |
| POST | `/auth/logout` | Revoke the current access token |
| GET | `/auth/me` | Current authenticated user |
| POST | `/auth/logout` | Revoke the current access token |
| GET/POST | `/admin/pages` | List/create pages |
| GET/PATCH | `/admin/pages/{id}` | Read/update draft page |
| POST | `/admin/pages/{id}/submit-review` | Submit a draft for review |
| POST | `/admin/pages/{id}/approve` | Approve a revision |
| POST | `/admin/pages/{id}/publish` | Publish an approved page |
| POST | `/admin/pages/{id}/archive` | Archive a page |
| GET | `/admin/pages/{id}/revisions` | Read immutable revision snapshots |
| GET/PATCH/DELETE | `/admin/pages/{id}` | Read/update/archive a page |
| POST | `/admin/pages/{id}/submit-review` | Submit a draft for review |
| POST | `/admin/pages/{id}/approve` | Approve a revision |
| POST | `/admin/pages/{id}/publish` | Publish an approved revision |
| POST | `/admin/pages/{id}/schedule` | Schedule approved publication |
| GET | `/admin/pages/{id}/revisions` | Revision history |
| GET/POST | `/admin/media` | List/upload media |
| GET | `/admin/leads` | Search and filter inquiries |
| PATCH | `/admin/leads/{id}` | Update lead status/assignment |
| GET/POST | `/admin/users` | Manage dashboard users |
| GET | `/admin/roles` | Read role and permission catalogue |
| GET | `/admin/activity` | Read administrative audit events |
| GET/PATCH | `/admin/settings/{scope}` | Manage authorized global/market settings |

## Bilingual content payload
Admin page writes carry both locale objects in one request. Either locale may be incomplete while the record remains a draft.

```json
{
  "slug": "digital-transformation",
  "market_scope": ["sa", "eg"],
  "status": "draft",
  "translations": {
    "ar": {
      "title": "حلول التحول الرقمي",
      "summary": "حلول تقنية تدعم نمو المؤسسات.",
      "body": []
    },
    "en": {
      "title": "Digital transformation solutions",
      "summary": "Technology solutions that support business growth.",
      "body": []
    }
  }
}
```

The server validates locale keys, market scope, slug uniqueness, content length and publishing requirements. The public resolver selects exactly one translation using the requested locale.

## Publishing invariants
1. Only users with the matching server-side permission can create, view, update, review, approve, publish or archive pages.
2. A page cannot be published until every required locale for its selected market scope passes validation.
3. Draft and review content never appears on public endpoints.
4. Page mutations and workflow transitions create immutable revision snapshots. A cross-module audit-event stream remains a future requirement.
5. Scheduled publishing stores timestamps in UTC and evaluates them consistently.
6. Publishing invalidates the relevant market/locale cache keys only after the database transaction commits.

## Security requirements
- Use Laravel authentication middleware (Sanctum or equivalent first-party session/token approach) with CSRF protection appropriate to the client.
- Enforce permissions through Laravel policies/gates on every admin request.
- Rate-limit public contact submissions and authentication attempts.
- Validate and normalize uploaded files; store them outside the executable application path.
- Never expose private lead data, user records, draft content or audit details through public endpoints.
- Do not store credentials in Git. Use environment variables and deployment secret management.
