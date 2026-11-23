# Architecture baseline

## Product boundary
NDS Technology corporate website, content platform and lead-generation system for Saudi Arabia and Egypt. This repository is independent of NDS ERP and must not connect to ERP production databases by default.

## System shape
- `apps/web`: Next.js presentation layer, public website and protected administration dashboard.
- `apps/api`: Laravel 13 REST API and domain modules.
- PostgreSQL: application-owned content, settings, identity and lead data only.
- `infra`: local development dependencies.

## Market and language model
Market is a first-class dimension: `sa` or `eg`. Locale is a separate dimension: `ar` or `en`. The supported public route matrix is `/{market}/{locale}`. Content must use stable content identifiers with market/locale variants.

The administration content editor must expose Arabic and English fields together in one screen. This is an authoring experience only: public rendering must resolve the active locale and return only that locale's content. Do not render Arabic and English versions together on normal public pages. Support RTL for Arabic and LTR for English, with a live locale-specific preview.

## Global administration dashboard
The dashboard is a core platform capability, not an optional add-on. It must be a polished, modern, responsive and highly interactive control center for the entire website.

### Website-wide control
- Overview dashboard with content, publishing, lead and activity summaries.
- Pages, reusable sections, navigation menus and footer management.
- Services, solutions, industries, case studies and portfolio.
- News, articles, announcements and editorial categories.
- Media library with upload, organization, metadata and alt text.
- Contact forms, submissions, leads and configurable notifications.
- Global settings, market-specific settings, locale settings and brand assets.
- SEO metadata, social sharing metadata, redirects and sitemap controls.
- User accounts, roles, permissions and administrative activity/audit log.

### Bilingual authoring experience
- Arabic and English inputs appear side by side or in a clearly paired layout on the same edit screen.
- Each translatable field has independent Arabic and English values and translation/publishing status.
- Market-specific content variants can be maintained for Saudi Arabia and Egypt without duplicating shared content unnecessarily.
- Provide RTL/LTR-aware editor controls and separate Arabic/English previews.
- Support draft, review, scheduled publication, publish, unpublish and revision history.
- Missing translations must be visible to editors; never silently substitute the other language in public output.
- Public delivery resolves the active market and locale and renders only the matching version.

### Experience and security
- Responsive desktop/tablet/mobile layouts, accessible keyboard interactions and clear loading/empty/error states.
- Fast navigation, global search, filters, bulk actions and contextual editing.
- Role-based authorization enforced by the Laravel API, not only by hiding frontend controls.
- Audit sensitive administrative actions and publishing events.
- Protect uploads and validate all inputs server-side.
- Preview drafts securely without exposing unpublished content publicly.

## Initial domain modules
1. Corporate pages and navigation
2. Services and solution pages
3. Case studies and portfolio
4. News and insights
5. Contact inquiries and leads
6. Media library
7. Market and locale content/settings
8. SEO and redirects
9. Users, roles, permissions and audit events
10. Publishing workflow and revisions

## Non-functional requirements
- Responsive, accessible UI with RTL/LTR support.
- Secure server-side validation and authorization.
- Environment-based configuration; no committed secrets.
- Automated tests and CI before production deployment.
- Backups and documented rollback for production data changes.
- Cache invalidation and locale-aware content delivery after publishing.

## Brand tokens
- Navy: `#0A2342`
- Royal blue: `#164E8F`
- Gold: `#D4AF37`

These are initial design tokens, not a finalized brand guideline.
