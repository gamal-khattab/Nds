# Architecture baseline

## Product boundary
NDS Technology corporate website and lead-generation platform for Saudi Arabia and Egypt. This repository is independent of NDS ERP and must not connect to ERP production databases by default.

## System shape
- `apps/web`: Next.js presentation layer and public experience.
- `apps/api`: Laravel 13 REST API and domain modules.
- PostgreSQL: application-owned data only.
- `infra`: local development dependencies.

## Market and language model
Market is a first-class dimension: `sa` or `eg`. Locale is a separate dimension: `ar` or `en`. The supported route matrix is `/{market}/{locale}`. Content should be keyed by stable content identifiers with market/locale variants.

## Initial domain modules
1. Corporate pages and navigation
2. Services and solution pages
3. Case studies and portfolio
4. News and insights
5. Contact inquiries and leads
6. Market, locale and site settings
7. SEO and redirects

## Non-functional requirements
- Responsive, accessible UI with RTL/LTR support.
- Secure server-side validation and authorization.
- Environment-based configuration; no committed secrets.
- Automated tests and CI before production deployment.
- Backups and documented rollback for production data changes.

## Brand tokens
- Navy: `#0A2342`
- Royal blue: `#164E8F`
- Gold: `#D4AF37`

These are initial design tokens, not a finalized brand guideline.
