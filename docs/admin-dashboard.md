# Global Website Administration Dashboard — Product Requirements

## 1. Product objective
Build a world-class, modern, responsive and highly interactive administration dashboard that gives authorized NDS Technology staff centralized control over the complete corporate website across Saudi Arabia and Egypt.

The dashboard is a core product requirement and must be designed as a first-class application experience, not a basic CRUD panel or an afterthought.

## 2. Core experience
- Premium visual design aligned with the NDS Technology brand system.
- Responsive layouts for desktop, tablet and mobile.
- Interactive overview with actionable KPIs, publishing queue, recent activity, content health and lead summaries.
- Persistent navigation, global search, contextual actions, filters, notifications and clear feedback states.
- Fast editing workflows, reusable components, bulk operations and confirmation for destructive actions.
- Accessible keyboard navigation, focus states and sensible empty/loading/error states.

## 3. Full website control
The dashboard must manage:
1. Website pages, landing pages and reusable content sections.
2. Header, navigation menus, footer and calls to action.
3. Services, solutions, industries and business offerings.
4. Case studies, projects, portfolio items and testimonials.
5. News, articles, announcements, categories and tags.
6. Media library, image/file metadata, alt text and organization.
7. Contact forms, form fields, submissions, leads and notification settings.
8. SEO titles/descriptions, canonical URLs, Open Graph data, redirects and sitemap settings.
9. Saudi and Egypt market settings, locale settings, contact details and market-specific brand/content configuration.
10. Admin users, roles, permissions and audit/activity history.
11. Publishing workflow, scheduled content, revisions and rollback to prior published versions.

## 4. Mandatory bilingual authoring — Arabic + English in one screen
This is a non-negotiable requirement.

- Every translatable content form must provide Arabic and English inputs together in the same editing screen.
- Use a paired/side-by-side layout on wide screens and a clear stacked paired layout on smaller screens; do not force editors to switch language tabs to enter the second translation.
- Arabic fields must support RTL and English fields LTR.
- Each language has its own title, slug where applicable, body, summary, SEO fields, CTA labels and relevant metadata.
- Show per-language completion/translation status and validation errors independently.
- Allow separate previews for Arabic and English directly from the editor.
- Market-specific variants must be supported where Saudi and Egypt content differs, while shared content should not needlessly be duplicated.
- Editors may save drafts with one language incomplete, but publishing rules must clearly show missing required translations and respect configured market/language publication requirements.

### Public website language resolution
The bilingual editor does not mean bilingual public pages:
- Resolve the active market and locale from the route, e.g. `/sa/ar`, `/sa/en`, `/eg/ar`, `/eg/en`.
- Deliver and render only the content matching that market and locale.
- Never append both Arabic and English text to a normal public page.
- Never silently show the other language as a fallback. If a translation is missing, use an explicitly configured policy (e.g. unpublished/not-found state or a deliberate editor-approved fallback) and make the missing translation visible in the dashboard.
- Keep locale-specific metadata, direction, typography and SEO output consistent with the selected locale.

## 5. Content workflow
Recommended lifecycle:
`Draft → In Review → Approved → Scheduled (optional) → Published → Archived`

Requirements:
- Autosave or safe draft saving with unsaved-change warnings.
- Revision history with author, timestamp and change summary.
- Preview unpublished content through secure, expiring preview access.
- Schedule publication/unpublication with timezone awareness.
- Revalidate relevant pages and caches after publish.
- Log who changed, approved, published or reverted content.

## 6. Roles and permissions
Start with configurable roles such as:
- Super Admin
- Website Administrator
- Content Manager
- Arabic Editor
- English Editor
- Reviewer/Approver
- Marketing/SEO Manager
- Leads Manager

Permissions must be enforced server-side by Laravel policies/authorization. Frontend visibility alone is not security. Support market/content-scope restrictions where appropriate.

## 7. Suggested dashboard navigation
- Overview
- Website Pages
- Navigation & Footer
- Services & Solutions
- Industries
- Projects & Case Studies
- News & Insights
- Media Library
- Forms & Leads
- SEO & Redirects
- Markets & Languages
- Users & Permissions
- Publishing & Revisions
- Activity Log
- System Settings

## 8. Data and API design implications
- Model content entities independently from their translations.
- Store locale-specific fields in translation records keyed by entity and locale; store market overrides separately or through a clear market+locale content dimension.
- Use stable content IDs and unique constraints for market/locale variants.
- Return a resolved content DTO for public requests based on market and locale; do not send every translation to anonymous public clients unless specifically needed.
- Keep admin endpoints authenticated and permission-checked.
- Validate and sanitize rich text, uploads, links and SEO fields.
- Add tests for locale resolution, missing translations, market overrides, authorization and publish/revision workflows.

## 9. Acceptance criteria
- An editor can create or edit one page and enter Arabic and English in the same screen without switching tabs.
- The editor can preview each language independently with correct RTL/LTR direction.
- A Saudi Arabic visitor sees only Saudi Arabic content; an Egypt English visitor sees only Egypt English content.
- Public pages never display both language versions together by default.
- Editors can see incomplete translations and cannot accidentally publish content that violates configured requirements.
- Authorized staff can manage all website content/settings from the dashboard.
- Unauthorized users cannot access admin data or perform admin actions through direct API calls.
- Publishing creates an auditable revision and updates the public content/cache safely.
- The dashboard works across supported screen sizes and provides clear loading, validation, success and error feedback.

## 10. Implementation status

Implementation snapshot: 2026-11-24.

Delivered in the repository:
- Laravel 13 API, PostgreSQL schema/migrations and Sanctum authentication foundation.
- Next.js BFF with HttpOnly cookie session handling.
- Bilingual page/content editing, translation-specific SEO metadata, revisions, review/approval, publish/archive and safe draft copies for published pages and content.
- Navigation/footer editor, market/locale settings, redirect manager, sitemap/robots, media library, leads, user/role management and audit activity.
- Scheduled publishing for pages and content, with a Laravel command scheduled every minute.
- Live overview metrics and scheduled queue loaded from permission-scoped API aggregates.
- GitHub Actions verification for the API test suite and web TypeScript/production build.

Still required before production:
- Live PostgreSQL provisioning, deployment, secrets, TLS/domain, backups and monitoring.
- First Super Admin provisioning through a controlled deployment process.
- Production cron invocation of `php artisan schedule:run` every minute.
- Browser end-to-end and acceptance tests against a deployed environment.
- Advanced SEO controls, richer structured data, and remaining workflow/permission UX refinements.

See [implementation status](implementation-status.md) for the verified test counts and the exact remaining boundaries.
