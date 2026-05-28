# Robita CIR Portal — Planned Upgrades & Improvements

> A living document. Items are grouped by theme and roughly ordered by impact within each group.
> Status tags: `[critical]` = blocks real usage, `[high]` = visible gap, `[medium]` = polish, `[low]` = nice-to-have.

---

## 1. Frontend–Backend Wiring (Most Urgent)

The backend API is fully operational. However, most portal pages still read from static data files in `src/data/*.js` instead of calling the live API. This is the single biggest gap between what the portal looks like and how it actually works.

### 1.1 Connect Dashboard to live API `[critical]`
**Current**: Reads from `data/portalResources.js`, `data/notices.js`, `data/researchGroups.js`. Stats and activity feed are hardcoded.  
**Fix**: Replace with calls to `/api/notices`, `/api/resources`, `/api/research-groups`, and `/api/auth/me`. Compute unread count from live notice data.

### 1.2 Connect Notice Board to live API `[critical]`
**Current**: Reads from `data/notices.js`. Mark-as-read is client-side state only — refreshing the page resets all unread statuses.  
**Fix**: Call `GET /api/notices` on mount. Call `POST /api/notices/:id/read` (which currently is a no-op stub) — implement server-side read tracking (requires a new `notice_reads` table or a JSONB column).

### 1.3 Connect Resource Hub to live API `[critical]`
**Current**: Reads from `data/portalResources.js`. Upload modal submits a toast and does nothing.  
**Fix**: Call `GET /api/resources` with filter params. Wire upload form to `POST /api/resources` (multipart). Wire download button to `GET /api/resources/:id/download`.

### 1.4 Connect Research Group Space to live API `[critical]`
**Current**: Reads group data from `data/researchGroups.js`, members from `data/members.js`. Invite modal conditionally calls the API (when `VITE_API_URL` is set) but remove and upload still show `addToast("coming soon")`.  
**Fix**: Load group from `GET /api/research-groups/:id`. Load members from `GET /api/members?research_group_id=:id`. Wire remove to `DELETE /api/members/:id`. Wire upload button to resources upload flow.

### 1.5 Connect People Directory to live API `[high]`
**Fix**: Replace static `data/members.js` with `GET /api/members` (paginated).

### 1.6 Connect My Profile to live API `[high]`
**Fix**: Load from `GET /api/profile/me`. Save changes via `PATCH /api/profile/me`. Wire avatar upload to `POST /api/profile/me/avatar`. Wire the API response's `avatar_path` to the auth-gated `/api/files/` endpoint.

### 1.7 Connect Public Pages to live API `[medium]`
Several public pages also use static data:
- `ResearchGroups.jsx` → `GET /api/research-groups`
- `RecentNews.jsx`, `NewsDetail.jsx` → `GET /api/news`
- `MemberProfile.jsx` → `GET /api/profile/:id`
- `Students.jsx` → `GET /api/members`

---

## 2. Missing Backend Features

### 2.1 Server-side notice read tracking `[high]`
**Current**: `POST /api/notices/:id/read` is a no-op. The `mark_read` call does nothing in the DB.  
**Fix**: Add a `notice_reads(user_id, notice_id, read_at)` table (or a `readers` JSONB column). The list endpoint returns a `read` boolean per notice per user. Alembic migration needed.

### 2.2 Password reset / forgot password flow `[high]`
**Current**: The Settings page is a stub. If a user forgets their password, they must contact the admin who edits the DB directly.  
**Fix**: `POST /api/auth/forgot-password` → generates a time-limited reset token (stored hashed, ~1 hour TTL), sends an email via SMTP/SendGrid. `POST /api/auth/reset-password?token=<raw>` → verifies token, updates hash, revokes all refresh tokens for that user.  
**Requires**: Email service integration (see §2.4).

### 2.3 Password change (Settings page) `[high]`
**Current**: Settings page is fully stubbed out.  
**Fix**: `POST /api/auth/change-password` — requires current password + new password. Back-end verifies bcrypt, hashes new, revokes all other refresh tokens for the user (force re-login on other devices).

### 2.4 Transactional email service `[high]`
**Current**: No email is sent for anything — invites, notices, password resets.  
**Fix**: Integrate `fastapi-mail` (or a simple `aiosmtplib` wrapper) backed by SMTP or an ESP (SendGrid / Mailgun). Initial use cases:
- Password reset link
- Member invite notification
- Weekly notice digest (optional, see §2.5)

### 2.5 Monthly update persistence `[medium]`
**Current**: The "Submit Update" modal in Research Group Space shows a form and fires a toast — no data is saved.  
**Fix**: Add `group_updates(id, research_group_id, submitted_by_id, month, summary, projects, developments, goals, submitted_at)` table. `POST /api/research-groups/:id/updates`. `GET /api/research-groups/:id/updates` returns history. Alembic migration needed.

### 2.6 Projects management `[medium]`
**Current**: Projects tab in Research Group Space shows 3 hardcoded placeholder projects.  
**Fix**: Add `projects(id, research_group_id, name, description, status, created_by_id)` table. Basic CRUD: create, update status, archive. Assign members to projects.

### 2.7 Admin panel / user management API `[medium]`
**Current**: No admin UI. All user management requires direct `psql` access.  
**Fix**: Add `/api/admin/users` endpoints — list users, change role, toggle `is_active`, force password reset. Gate all routes with `USER_MANAGE` permission (admin only). A minimal admin UI in the portal (separate section) would save significant maintenance time.

### 2.8 Event / seminar management `[low]`
**Current**: Dashboard shows upcoming events as hardcoded static data.  
**Fix**: `events(id, title, type, date, description, created_by_id)` table. Events show on the dashboard and in a dedicated calendar view.

---

## 3. Authentication & Security

### 3.1 Institutional SSO (IIITA OAuth/SAML) `[high]`
**Current**: Username + password only. Credentials are separate from the institutional IIITA account.  
**Fix**: Integrate IIITA's SSO provider (if OAuth2/SAML is available). Users log in with their `@iiita.ac.in` credentials. On first login, auto-provision the account with `Student` role. Significantly reduces the onboarding burden (no manual account creation, no separate password).

### 3.2 Two-factor authentication `[low]`
TOTP-based 2FA (Google Authenticator compatible). Most critical for Admin and President accounts.

### 3.3 Rate limiting on more endpoints `[medium]`
**Current**: Only `POST /api/auth/login` is rate-limited (5/min).  
**Fix**: Also rate-limit `POST /api/auth/forgot-password` (1/min), `POST /api/profile/me/avatar` (10/min), `POST /api/resources` (10/min).

### 3.4 Refresh token family tracking (detect theft) `[low]`
**Current**: Rotation revokes the old token on each `/refresh` call. A leaked token can be used once before detection.  
**Fix**: Store a `family_id` on each refresh token. If a revoked token is presented, revoke the entire family (all sessions for that user). This is the industry-standard protection against refresh token theft.

---

## 4. Data & Storage

### 4.1 Migrate `publications` and `achievements` from JSON to JSONB `[medium]`
**Current**: These columns are `JSON` type. JSONB would enable:
- GIN indexing for fast full-text search within publications
- `@>` containment queries (find all users with a publication in venue X)
- The `jsonb_path_ops` index (noted as a TODO in migration 0002)  
**Fix**: Alembic migration `ALTER COLUMN publications TYPE JSONB USING publications::jsonb`. No application code change needed.

### 4.2 Full-text search on profiles and resources `[medium]`
**Current**: No search across member bios, publication titles, or resource descriptions.  
**Fix**: PostgreSQL `tsvector` + GIN index on `users.bio || skills`, `resources.title || description`. A single `GET /api/search?q=` endpoint returning results across multiple entities.

### 4.3 Thumbnail generation for uploaded resources `[low]`
Generate a preview thumbnail (first page of PDF, first slide of PPTX) when a resource is uploaded. Store as a small JPEG in MinIO alongside the source file. Display inline in the Resource Hub list.  
**Requires**: Background job queue (see §5.1). Tools: `pdf2image`, `python-pptx`.

### 4.4 File type validation beyond MIME type `[medium]`
**Current**: File extension is derived from the original filename; MIME type is passed through from the client (untrusted).  
**Fix**: Use `python-magic` to check the actual file bytes, not the MIME type provided by the browser. Reject files whose magic bytes don't match their declared type.

---

## 5. Infrastructure & Operations

### 5.1 Background job queue `[high]`
**Current**: All operations are synchronous inside the HTTP request cycle. File processing, emails, and notification fanout will block requests.  
**Fix**: Add **Celery** (or **arq** for a lighter async option) with Redis as the broker. Use for:
- Sending transactional emails
- Thumbnail generation
- Periodic notice digest emails
- Cleaning up expired refresh tokens (`DELETE FROM refresh_tokens WHERE expires_at < now()`)

### 5.2 Caching layer `[medium]`
**Current**: Every request to `/api/research-groups` hits the DB. The groups list changes infrequently.  
**Fix**: Redis cache with a short TTL (5 minutes) for:
- Research groups list
- Public member profiles
- News article list
**Tool**: `fastapi-cache2` or a manual `aioredis` wrapper.

### 5.3 CI/CD pipeline `[high]`
**Current**: No automated testing, linting, or deployment pipeline. Changes are built and deployed manually.  
**Fix**: GitHub Actions workflow:
1. On PR: `pytest` (backend), ESLint + Vite build check (frontend)
2. On merge to `main`: build Docker images, push to registry, `docker compose pull && up -d` on the server (or Kubernetes rollout if moving to k8s)
3. Block merges if tests fail

### 5.4 Log aggregation `[medium]`
**Current**: Logs go to container stdout. Readable via `docker compose logs` but not queryable or retained long-term.  
**Fix**: Ship logs to a structured log store:
- Self-hosted: **Loki + Grafana** (lightweight, Docker-native)
- Managed: Papertrail, Logtail, or Datadog

### 5.5 Health monitoring and alerts `[medium]`
**Current**: `/health` and `/health/db` endpoints exist but nothing monitors them.  
**Fix**: Add **Prometheus** metrics endpoint (`/metrics`) via `prometheus-fastapi-instrumentator`. Grafana dashboard for:
- Request rate and latency per endpoint
- DB pool utilization
- MinIO storage usage
- 5xx error rate

### 5.6 Automated DB backups `[high]`
**Current**: Manual `pg_dump` only. A server crash would lose all data.  
**Fix**: Cron job inside the `db` container or a sidecar container: daily `pg_dump` piped to a dated file in a backup S3 bucket (separate from the MinIO bucket). Retain 30 days. Alert on backup failure.

### 5.7 Wheels/offline build — long-term `[medium]`
**Current**: Pre-downloaded Python wheels are committed to the repository (29 MB). This works but is fragile — wheels need manual regeneration on every package update.  
**Fix options**:
- Set up a private PyPI mirror (devpi or Nexus) on the IIIT-A intranet
- Configure Docker BuildKit with a persistent pip cache volume
- (Recommended) Move to a GitHub-Actions-based build that pushes pre-built images to a registry. The deploy server just pulls the image — no build or internet access needed.

---

## 6. Frontend & UX

### 6.1 Global search bar `[high]`
A search input in the portal sidebar or navbar. Searches across members, resources, notices, and news in a single call to `GET /api/search?q=`. Shows categorized results with links.

### 6.2 Pagination UI `[high]`
**Current**: The backend supports `?skip=&limit=` pagination on all list endpoints. The frontend ignores this and fetches all results (or loads from static data).  
**Fix**: Add "Load more" buttons or page controls on Resource Hub, Notice Board, and People Directory.

### 6.3 In-browser file preview `[medium]`
PDF and image resources could be previewed inside the portal using a PDF.js viewer or a `<img>` / `<iframe>` embed. Removes the need to download files just to check content.

### 6.4 Notification bell (real-time) `[medium]`
A bell icon in the portal navbar showing unread notice count. Requires:
- Server-Sent Events (SSE) endpoint: `GET /api/notifications/stream` — pushes new notice IDs as they are created
- Or a polling fallback: `GET /api/notifications/unread-count` every 60 seconds

### 6.5 Dark/light mode toggle `[low]`
**Current**: Dark theme is hardcoded in `index.css`. There is no user preference setting.  
**Fix**: CSS custom properties already use a token system (`--color-primary`, etc.). Adding a `data-theme` attribute to `<html>` and a light-theme override is straightforward. Store preference in `localStorage`.

### 6.6 Mobile responsiveness audit `[medium]`
The portal sidebar and dashboard cards have responsive breakpoints but have not been systematically tested on small screens. A mobile-first audit pass would catch wrapping issues and tap-target sizes.

### 6.7 Accessibility (WCAG 2.1 AA) `[medium]`
- Add `aria-label` to icon-only buttons (Download, Remove, etc.)
- Ensure colour contrast ratios meet AA standard (some muted text may be borderline on dark backgrounds)
- Keyboard navigation through modal dialogs (focus trap)
- Screen-reader-friendly form validation messages

### 6.8 Progressive Web App (PWA) `[low]`
Add a `manifest.json` and a Service Worker (Vite has first-class PWA plugin support via `vite-plugin-pwa`). Enables:
- Install to home screen on mobile
- Offline cache for static pages and the research groups list

---

## 7. Academic Features

### 7.1 Publication import from DOI / Google Scholar `[medium]`
Instead of manually entering each publication field, allow members to paste a DOI or Google Scholar link. The backend calls the CrossRef or Semantic Scholar API to auto-populate the title, venue, year, and authors.

### 7.2 BibTeX / citation export `[low]`
Add an "Export citations" button on a member's public profile. Generates a `.bib` file from their stored publications. Useful for thesis preparation.

### 7.3 Research group publication page `[medium]`
A dedicated page listing all publications from members of a given research group, sorted by year. Aggregated from each member's `publications` JSON. Requires the JSON → JSONB migration (§4.1) for efficient querying.

### 7.4 Resource versioning `[low]`
Allow an RG Lead to upload an updated version of a resource (e.g., "Thesis Template v2") linked to the original, preserving the download history and old version.

---

## 8. Technical Debt

### 8.1 Remove static data fallbacks from portal pages
Once all portal pages are wired to the live API (§1.*), the `src/data/*.js` files should be removed (or kept only for the genuinely static public pages like Mentors and ManagementCommittee). Having both static and live data paths makes bugs harder to trace.

### 8.2 Unify `member_count` maintenance
`member_count` on `research_groups` is manually adjusted by `_adjust_member_count()` on every invite/remove. This can drift if rows are manipulated directly via `psql`. A DB trigger or a VIEW that computes the count live would be more reliable. Alternatively: a nightly reconciliation job.

### 8.3 Replace `String(36)` primary keys with native `UUID` type
All IDs are stored as `VARCHAR(36)` strings. PostgreSQL has a native `UUID` type that is more compact, indexable, and semantically correct. Migrating requires changing all PK/FK columns — significant but doable as a single migration.

### 8.4 Structured logging in backend
**Current**: `logger.warning(...)` with unstructured strings.  
**Fix**: Use `structlog` or `python-json-logger`. Every request logs: method, path, status, duration, user_id. Every error logs: exception type, stack trace, request context. Makes log aggregation (§5.4) far more useful.

### 8.5 OpenAPI schema cleanup
Several response schemas are inconsistent — some endpoints return ORM models directly (not explicitly modelled), some use `PublicProfileOut` while others return `UserOut`. A full audit of all response types would improve generated client code quality.

---

## Priority Summary

| Priority | Items |
|---|---|
| **Do first** (blocks real usage) | 1.1–1.7 (API wiring), 2.2 (password reset), 2.3 (password change), 2.4 (email), 5.3 (CI/CD), 5.6 (DB backups) |
| **Do next** (visible gaps) | 2.1 (notice read tracking), 2.7 (admin panel), 3.1 (SSO), 4.4 (file validation), 5.1 (job queue), 6.1 (search), 6.2 (pagination UI) |
| **Polish** | 4.1 (JSONB), 4.2 (full-text search), 5.2 (caching), 5.4–5.5 (observability), 6.3–6.4 (preview, notifications), 7.1–7.3 (academic features) |
| **Nice-to-have** | 3.2 (2FA), 4.3 (thumbnails), 6.5–6.8 (dark mode, PWA, a11y), 7.4 (versioning), 8.1–8.5 (tech debt) |
