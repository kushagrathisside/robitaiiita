# Robita CIR Portal — Upgrade Tracker

> Living document. Updated after each major session.
> Status: `[critical]` blocks usage · `[high]` visible gap · `[medium]` polish · `[low]` nice-to-have
> Completed items are ~~struck through~~ and marked ✅.

---

## ✅ Completed (Session 2 — 2026-05-29)

Everything below was implemented and committed in the most recent session.

| # | Item | Notes |
|---|---|---|
| 1.1–1.7 | **All portal + public pages wired to live API** | No more `src/data/*.js` reads in portal. Static fallbacks remain only for Mentors, ManagementCommittee, Gallery (genuinely static). |
| 2.1 | **Server-side notice read tracking** | `notice_reads(notice_id, user_id)` table; `POST /api/notices/:id/read` and `DELETE /api/notices/:id/read`; `is_read` flag returned per notice per user. |
| 2.5 | **Monthly update persistence** | `group_updates` table + `/api/group-updates` CRUD; ResearchGroupSpace wired to it. |
| 2.6 | **Projects management** | `projects` + `project_members` tables; `/api/projects` CRUD; Projects tab in ResearchGroupSpace wired. |
| 2.7 | **Admin panel + user management API** | `/api/admin/users` (list, create, patch role/status, reset password); AdminPanel React page with user editor + CMS content editor; visible to Admin and CIR Head in sidebar. |
| — | **Faculty / Alumni / CIR Head roles** | New roles in `userrole` enum; `faculty_profiles` and `alumni_profiles` extension tables; `PUT /api/profile/me/faculty` and `PUT /api/profile/me/alumni`; CIR Head replaces President. |
| — | **Normalized publications & achievements** | Separate `publications` and `achievements` tables (was JSON blob in users); `/api/publications` and `/api/achievements` full CRUD; `PublicProfileOut` includes both via JOIN. |
| — | **Page content CMS** | `page_content` table with 8 seed blocks (home, research, society, academics); `PATCH /api/page-content/:slug` gated by `CONTENT_EDIT` permission (CIR Head + Admin); editable in AdminPanel. |
| — | **Research groups PATCH** | `PATCH /api/research-groups/:id` for RG Lead (own group) and elevated roles. |
| — | **Members table normalised** | Dropped denorm columns (`name`, `email`, `program`, `batch`, `role`); added `role_in_group` (`lead`/`member`); `list_members` does JOIN with users. |

---

## 1. Authentication & Account Management

### 1.1 Password change (Settings page) `[high]`
**Current**: Settings page shows account info but the change-password form is a stub.
**Fix**: `POST /api/auth/change-password` — verify current bcrypt hash, hash new, revoke all other refresh tokens for the user (force re-login on other devices). Wire the Settings page form.

### 1.2 Password reset / forgot password `[high]`
**Current**: Forgotten passwords require an Admin to edit the DB or use the admin reset endpoint.
**Fix**: `POST /api/auth/forgot-password` → generate a time-limited token (hashed, 1 hour TTL), email a reset link. `POST /api/auth/reset-password?token=<raw>` → verify, update hash, revoke all refresh tokens.
**Requires**: email integration (§1.3).

### 1.3 Transactional email `[high]`
**Current**: No email sent for anything — invites, password resets, notice digests.
**Fix**: Integrate `fastapi-mail` (backed by SMTP/SendGrid/Mailgun). Wire to:
- Password reset link (§1.2)
- Member invite notification
- Optional: weekly unread-notice digest

### 1.4 Institutional SSO (IIITA OAuth/SAML) `[medium]`
**Current**: Separate username + password, unlinked from `@iiita.ac.in` credentials.
**Fix**: Integrate IIITA's SSO provider if OAuth2/SAML is exposed. Auto-provision `Student` role on first login. Eliminates the manual account-creation burden.

### 1.5 Rate limiting on additional endpoints `[medium]`
**Current**: Only `POST /api/auth/login` is rate-limited (5/min).
**Fix**: Add limits — `POST /api/auth/forgot-password` (1/min), `POST /api/profile/me/avatar` (10/min), `POST /api/resources` (10/min), `POST /api/admin/users` (20/min).

### 1.6 Refresh token family tracking `[low]`
**Current**: Rotation revokes the old token; a stolen token can be used once before detection.
**Fix**: Store a `family_id` per token. If a revoked token is presented, revoke the entire family (all sessions for that user).

### 1.7 Two-factor authentication `[low]`
TOTP-based 2FA (Google Authenticator). Highest value for Admin and CIR Head accounts.

---

## 2. Frontend & UX

### 2.1 Figma redesign implementation `[high]`
**Current**: UI uses the original dark theme but spacing, component polish, and visual hierarchy still match the initial scaffold, not the Figma brief.
**Fix**: Once Figma designs are shared (brief is in `docs/figma-design-brief.md`), implement the redesigned component library and page layouts. Priority order from the brief: Design System → Layouts → Home → Dashboard → remaining pages.

### 2.2 Settings page — password change UI `[high]`
**Current**: Settings page renders but all form fields are stubs with no API calls.
**Fix**: Wire the change-password form to `POST /api/auth/change-password` (§1.1). Add sections for notification preferences and account info.

### 2.3 Global search bar `[high]`
**Current**: No cross-entity search exists.
**Fix**: Backend: `GET /api/search?q=` querying members, resources, notices, news via `tsvector` (§3.2). Frontend: search input in sidebar or top bar showing categorised results.

### 2.4 Pagination UI `[high]`
**Current**: All list endpoints support `?skip=&limit=` but the frontend fetches everything in one call.
**Fix**: Add "Load more" / page controls to Resource Hub, Notice Board, and People Directory.

### 2.5 Remove remaining static data files `[medium]`
**Current**: `src/data/mentors.js`, `managementCommittee.js`, `gallery.js`, `academics.js`, `societyActivities.js`, `navLinks.js` are still static.
**Fix**: Move Mentors and Management Committee data into DB (new `faculty_profiles`/`users` for mentors; `management_committee` entries for MC). Or keep as static if content changes very rarely — document the decision. Remove `portalResources.js`, `notices.js`, `members.js`, `researchGroups.js`, `news.js` immediately (already replaced by live API).

### 2.6 Notification bell — real-time `[medium]`
**Current**: Unread count in sidebar fetches on mount only (no live updates).
**Fix**: SSE endpoint `GET /api/notifications/stream` to push new notice IDs as they're created. Or polling fallback: `GET /api/notifications/unread-count` every 60 s.

### 2.7 In-browser file preview `[medium]`
PDF and image resources could be previewed inline (PDF.js viewer or `<iframe>`) to avoid download-to-read.

### 2.8 Mobile responsiveness audit `[medium]`
Portal sidebar and dashboard cards have breakpoints but haven't been tested on phones. A mobile-first pass would catch tap-target sizes and overflow issues.

### 2.9 Accessibility (WCAG 2.1 AA) `[medium]`
- `aria-label` on icon-only buttons (Download, Remove, etc.)
- Colour contrast audit (some muted text may be borderline on dark backgrounds)
- Focus trap in modals
- Screen-reader-friendly form validation

### 2.10 Dark/light mode toggle `[low]`
CSS custom properties already use a token system. Adding a `data-theme` attribute and a light-theme override block is straightforward; persist in `localStorage`.

### 2.11 Progressive Web App (PWA) `[low]`
`vite-plugin-pwa` + `manifest.json` + Service Worker. Enables home-screen install and offline cache of static pages and the research groups list.

---

## 3. Data & Storage

### 3.1 Full-text search `[medium]`
**Current**: No search across member bios, publication titles, or resource descriptions.
**Fix**: PostgreSQL `tsvector` + GIN index on relevant columns. `GET /api/search?q=` returning results across members, resources, news, notices.

### 3.2 File type validation beyond MIME type `[medium]`
**Current**: MIME type is passed through from the browser (untrusted).
**Fix**: Use `python-magic` to inspect actual file bytes. Reject files whose magic bytes don't match the declared MIME type.

### 3.3 Thumbnail generation for resources `[low]`
Generate a preview thumbnail (first PDF page or first PPTX slide) on upload. Store in MinIO. Display inline in Resource Hub.
**Requires**: background job queue (§4.1).

### 3.4 Resource versioning `[low]`
Allow an RG Lead to upload an updated version of a resource (linked to the original), preserving download history and the old file.

---

## 4. Infrastructure & Operations

### 4.1 Background job queue `[high]`
**Current**: All operations are synchronous in the HTTP request cycle. Email sends, thumbnail generation, and notification fanout will block requests as usage grows.
**Fix**: Add **arq** (lightweight async, no Celery worker process needed) or **Celery** with Redis broker. Initial jobs:
- Transactional emails (§1.3)
- Thumbnail generation (§3.3)
- Expired refresh token cleanup

### 4.2 CI/CD pipeline `[high]`
**Current**: Changes are built and deployed manually. No automated test gate.
**Fix**: GitHub Actions workflow:
1. On PR: `pytest` (backend), ESLint + Vite build check (frontend)
2. On merge to `main`: build Docker images, push to registry, `docker compose pull && up -d` on server
3. Block merges if tests or build fail

### 4.3 Automated DB backups `[high]`
**Current**: Manual `pg_dump` only.
**Fix**: Cron sidecar running daily `pg_dump` → compressed file in a separate S3 bucket. 30-day retention. Alert on backup failure (email or webhook).

### 4.4 Caching layer `[medium]`
**Current**: Every `/api/research-groups` call hits the DB; list changes infrequently.
**Fix**: Redis with 5-minute TTL for research groups list, public member profiles, news list. `fastapi-cache2` or manual `aioredis` wrapper.

### 4.5 Log aggregation `[medium]`
**Current**: Logs go to container stdout, readable only via `docker compose logs`.
**Fix**: Self-hosted **Loki + Grafana** (Docker-native) or managed (Papertrail/Logtail).

### 4.6 Health monitoring & alerts `[medium]`
**Current**: `/health` and `/health/db` endpoints exist but nothing watches them.
**Fix**: `prometheus-fastapi-instrumentator` for `/metrics`. Grafana dashboard: request rate/latency, DB pool utilisation, MinIO storage, 5xx rate.

### 4.7 Offline build — long-term `[medium]`
**Current**: Python wheels (29 MB) and `node_modules` (128 MB transferred) are committed / copied into Docker at build time. Works but fragile on package updates.
**Recommended fix**: GitHub Actions builds Docker images and pushes to a registry. The production server just does `docker pull` — no build or internet access needed on-premise.

---

## 5. Academic Features

### 5.1 Events / seminar management `[medium]`
**Current**: Dashboard "Upcoming" section is static.
**Fix**: `events(id, title, type, date, description, created_by_id)` table. MC/CIR Head can create events. Events appear on the dashboard and in a calendar view.

### 5.2 Publication import from DOI `[medium]`
Allow members to paste a DOI or Google Scholar URL. Backend calls CrossRef / Semantic Scholar API to auto-populate title, venue, year, authors.

### 5.3 Research group publication page `[medium]`
Dedicated public page listing all publications from members of a given group, sorted by year. Queries the normalised `publications` table with a simple JOIN.

### 5.4 BibTeX / citation export `[low]`
"Export citations" button on member public profile generates a `.bib` file from their stored publications.

---

## 6. Technical Debt

### 6.1 `member_count` drift prevention `[medium]`
`member_count` on `research_groups` is manually adjusted by `_adjust_member_count()`. It will drift if rows are edited via psql directly.
**Fix**: Replace with a DB VIEW that computes `COUNT(*)` from the `members` table live. Or a nightly reconciliation job.

### 6.2 UUID primary keys `[low]`
All PKs are `VARCHAR(36)`. PostgreSQL's native `UUID` type is more compact, has index-friendly storage, and is semantically correct.
**Fix**: Single Alembic migration changing all PK/FK columns. Large but mechanical.

### 6.3 Structured logging `[medium]`
**Current**: `logger.warning(...)` with plain strings.
**Fix**: `structlog` or `python-json-logger`. Log method, path, status, duration, user_id on every request. Stack trace + request context on errors. Makes §4.5 far more useful.

### 6.4 OpenAPI schema cleanup `[medium]`
Several endpoints return ORM objects directly instead of explicit response schemas.
**Fix**: Audit all routers; ensure every endpoint declares a typed `response_model`. Consistent use of `UserOut` vs `PublicProfileOut` vs custom schemas.

---

## Priority Summary (updated)

| Wave | Items | Est. effort |
|---|---|---|
| **Wave 1** — auth gaps (blocks real user onboarding) | 1.1 password change · 1.2 password reset · 1.3 email service | ~2 days |
| **Wave 2** — frontend polish | 2.1 Figma redesign impl · 2.2 Settings UI · 2.4 pagination · 2.5 static data cleanup | ~3–5 days |
| **Wave 3** — infra hardening | 4.1 job queue · 4.2 CI/CD · 4.3 DB backups | ~2 days |
| **Wave 4** — search & discovery | 2.3 global search · 3.1 full-text search backend | ~1 day |
| **Wave 5** — academic features | 5.1 events · 5.2 DOI import · 5.3 group publication page | ~2 days |
| **Anytime** | 1.5 rate limits · 2.6–2.9 UX polish · 3.2 file validation · 4.4–4.6 observability · 6.1–6.4 tech debt | ongoing |
| **Low priority** | 1.6–1.7 token hardening · 2.10–2.11 dark mode/PWA · 3.3–3.4 thumbnails/versioning · 5.4 BibTeX · 6.2 UUID PKs | backlog |

---

## Dependency Map

```
email service (1.3)
    └── password reset (1.2)
    └── member invite notifications
    └── notice digest
    
job queue (4.1)
    └── email async (1.3)
    └── thumbnail gen (3.3)
    
full-text search backend (3.1)
    └── global search bar (2.3)
    
Figma designs (external)
    └── full UI redesign (2.1)
    
CI/CD (4.2)
    └── offline build long-term fix (4.7)
```
