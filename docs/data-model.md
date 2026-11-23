# Initial Data Model

Status: logical schema proposal for the Laravel/PostgreSQL implementation. No migrations have been applied.

## Core entities
- `users`: dashboard identities, status and authentication fields.
- `roles`, `permissions`, `role_user`, `permission_role`: server-enforced page-management access control.
- `markets`: stable codes `sa` and `eg`, display metadata and default locale.
- `locales`: stable codes `ar` and `en`, direction and enabled status.
- `pages`: stable content identity, slug, type, status, market scope, author and timestamps.
- `page_translations`: one row per page and locale; title, summary, structured body, SEO title and SEO description.
- `page_revisions`: immutable JSON snapshots of content and translation state.
- `media_assets`: storage key, MIME type, size, dimensions, checksum, alt text by locale and uploader.
- `contact_leads`: public inquiries, consent timestamp, market/locale, assignment and workflow status.
- `content_entries`, `content_entry_translations`, `content_entry_revisions`: shared bilingual content engine for services, industries, projects and articles.
- `media_assets`, `media_asset_translations`: file metadata, checksum, dimensions, uploader and localized alt text/captions.
- `audit_events`: actor, action, subject, before/after metadata, request correlation ID and timestamp.
- `site_settings`: typed key/value settings scoped globally or to a market/locale.

## Integrity rules
- Unique `(page_id, locale_id)` for translations.
- Unique page slug within the defined market/locale routing scope.
- Foreign keys for ownership, authorship, assignment and audit actor references.
- Restrict deletion of users referenced by immutable audit history; deactivate accounts instead.
- Use JSONB for structured page blocks and revision snapshots, not for core relational identity.
- Store timestamps in UTC; render using the configured market timezone.
- Index publication status, market scope, locale, slug, lead status and creation timestamps.

## Translation and market resolution
A page is a stable entity; translations are separate records. Market overrides should be explicit and sparse. Public resolution order is:
1. Exact page + requested market + requested locale variant.
2. Shared/global page + requested locale, only when the page is explicitly marked globally shared.
3. Otherwise return 404 / unavailable translation.

Never silently substitute Arabic for English or English for Arabic.

## Migration policy
- Implement migrations in small reviewable batches.
- Add foreign keys, unique constraints and indexes alongside each domain feature.
- Add automated tests for cross-market isolation and locale resolution.
- Back up the target database before any production migration.
- No production migration is authorized by this design document.
