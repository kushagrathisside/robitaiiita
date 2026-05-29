# Robita CIR Portal — Upgrade Tracker

> Living document. Updated after each major session.
> Status: `[critical]` blocks usage · `[high]` visible gap · `[medium]` polish · `[low]` nice-to-have
> Completed items are ~~struck through~~ and marked ✅.

---

## ✅ Completed (Session 4 — 2026-05-29)

All 17 bugs catalogued in the B1–B17 audit were implemented.

| # | Bug | Resolution |
|---|---|---|
| B1 | `withCredentials: false` in Axios | Changed to `true`; refresh-token cookie now sent on same-origin requests |
| B2 | No access-token auto-refresh | Added queued refresh interceptor in `api.js` — 401 triggers silent refresh + retry |
| B3 | `logout()` didn't call backend | `authApi.logout()` called (fire-and-forget) before clearing local state |
| B4 | Password-reset email hardcodes localhost | Added `FRONTEND_BASE_URL` setting; used in `auth.py` reset URL |
| B5 | Bell button in PortalLayout did nothing | Added `onClick` → navigate to `/portal/notices` |
| B6 | MinIO download failed (CORS + Axios blob + 302) | Download endpoint returns JSON `{url, filename, local}`; frontend opens S3 URLs natively |
| B7 | Admin reset-password used URL query param | Changed to request body `{new_password}` |
| B8 | `/portal/admin` missing from `routeTitles` | Added to map; top bar now shows "Admin Panel" |
| B9 | No edit button for notices | Edit button + pre-filled modal wired to `PATCH /api/notices/{id}` |
| B10 | No edit/delete for projects | Edit (pencil) + delete (trash) buttons on project cards |
| B11 | No faculty/alumni profile editor in MyProfile | "Faculty Profile" and "Career" tabs added with full CRUD |
| B12 | No download button in ResearchGroupSpace resources tab | Download button added using shared `downloadResource()` helper |
| B13 | Notification prefs didn't persist | Persisted in `localStorage` (key `robita_notif_prefs`) |
| B14 | `GET /api/news` had no `category` filter | Added `category` query param to `list_news`; api.js passes it through |
| B15 | RG Lead couldn't remove own group members | Added `MEMBER_REMOVE` to RG Lead in rbac.py; `assert_group_scope` in members.py remove endpoint |
| B16 | MC portfolio leads saw "No research group" error | Tailored empty state with helpful links to Notice Board + Resource Hub |
| B17 | Contact form was a fake send | `POST /api/public/contact` endpoint + `send_contact_message()` helper; Contact.jsx wired to it |

Also added `COOKIE_SECURE` setting (default `false`; set `true` in production for HTTPS-only cookie). Docs updated: `07-api.md`, `06-security.md`, `09-deployment.md`.

---

## ✅ Completed (Session 3 — 2026-05-29)

Wave 1/3/4/5 items implemented in this session.

| # | Item | Notes |
|---|---|---|
| 1.1 | **Password change** | `POST /api/auth/change-password`; Settings page form wired. |
| 1.2 | **Forgot / reset password** | `POST /api/auth/forgot-password` + `POST /api/auth/reset-password`; `password_reset_tokens` table; `/reset-password` page. |
| 1.3 | **Transactional email** | `aiosmtplib` helper in `backend/app/email.py`; graceful no-op when SMTP unconfigured. |
| 1.5 | **Rate limiting** | `forgot-password` rate-limited 3/min. |
| 2.2 | **Settings password change UI** | Change-password form wired to API; displays correctly for local vs ERP accounts. |
| 2.3 | **Global search** | `GET /api/search?q=` with `websearch_to_tsquery`; sidebar search bar with debounce + dropdown results. |
| 2.4 | **Pagination / "Load more"** | Notice Board and Resource Hub have "Load more" buttons. |
| 2.5 | **Mentors + MC pages wired to live API** | `/api/public/mentors` and `/api/public/committee` endpoints; static `mentors.js` and `managementCommittee.js` deleted. |
| 4.1 | **Background job queue** | arq worker service in Docker Compose; Redis-backed; email dispatch deferred to arq. |
| 4.2 | **CI/CD** | GitHub Actions workflow: pytest + ESLint + Vite build on PRs. |
| 4.3 | **Daily DB backups** | `backup` sidecar service in docker-compose with pg_dump cron + 30-day retention. |
| 5.1 | **Events / seminar management** | `events` table + `/api/events` CRUD; Dashboard "Upcoming" section wired. |
| 5.2 | **DOI publication import** | `GET /api/publications/import-doi?doi=` using CrossRef API; "Import DOI" input in MyProfile. |
| 5.3 | **Group publication page** | `/research-groups/:groupId/publications` public page; aggregates all member pubs sorted by year. |
| — | **CIR Head / President role clarification** | `position_title` column added (migration 0005); CIR Head = faculty; President = MC with `position_title = "President"`; IRR research group formalised. |
| — | **`auth_provider` field** | Ready for future ERP/SSO; Settings page shows "Managed by ERP" for non-local accounts. |
| — | **Worker healthcheck fixed** | Worker inherited HTTP healthcheck from Dockerfile; overridden with Redis ping in docker-compose.yml. |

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

## ~~🐛 Bugs & Broken Functionality~~ ✅ All fixed (2026-05-29)

Catalogued by a full codebase audit. Items marked `[critical]` are broken right now; `[high]` are missing features that have a backend but no frontend; `[medium]` are UX gaps or doc mismatches.

---

### B1. Axios `withCredentials: false` — refresh + logout are broken `[critical]`

**File:** `frontend/src/lib/api.js:23`  
**Problem:** The Axios client sets `withCredentials: false`. The refresh token is stored as an `httponly` cookie. With `withCredentials: false`, the browser never sends the cookie in requests and never saves cookies from responses. This means:
- `POST /api/auth/refresh` never receives the `refresh_token` cookie → token refresh is impossible.
- `POST /api/auth/logout` never receives the cookie → the server-side refresh token is never revoked.
- After the 15-minute access token expires, the user is silently logged out with no way to recover.

**Fix:** Change `withCredentials: false` to `withCredentials: true` in the Axios instance. Also requires `CORS_ORIGINS` on the backend to allow credentials (add `allow_credentials=True` in the FastAPI CORS middleware).

---

### B2. No access token auto-refresh — users kicked out every 15 minutes `[critical]`

**File:** `frontend/src/context/AuthContext.jsx`  
**Problem:** No code calls `POST /api/auth/refresh`. When the access token (15-min TTL) expires, the next API call returns 401, the interceptor fires `auth:expired`, and the user is silently redirected to the public home page, losing their current work. There is no "session expired" notice.

**Fix (depends on B1):** Add an Axios response interceptor that, on 401, attempts `POST /api/auth/refresh` once, updates the token, and retries the original request. If refresh fails, fire `auth:expired` and show a "Session expired — please log in" toast. Reference: token-rotation interceptor pattern.

---

### B3. `logout()` doesn't call backend — server session not revoked `[critical]`

**File:** `frontend/src/context/AuthContext.jsx:65-68`  
**Problem:** `logout()` only calls `clearAccessToken()` and `setUser(null)`. It never calls `POST /api/auth/logout`. The refresh token stays valid in the DB for up to 30 days. A stolen cookie could be used to re-authenticate.

**Fix:** Call `authApi.logout()` (needs `withCredentials: true` from B1) before clearing local state. Handle the case where the call fails (network down) gracefully — still clear local state.

---

### B4. Password-reset email hardcodes `http://localhost` `[critical]`

**File:** `backend/app/routers/auth.py:229`  
**Problem:** `reset_url = f"http://localhost/reset-password?token={raw_token}"` — hard-coded to localhost. Any non-localhost deployment (staging, production) sends reset links pointing to localhost, which the user's browser cannot reach.

**Fix:** Add a `FRONTEND_BASE_URL` environment variable (e.g. `https://robita.iiita.ac.in`) and use it: `reset_url = f"{settings.frontend_base_url}/reset-password?token={raw_token}"`. Add the env var to `.env.example`, `docker-compose.yml`, and `backend/app/config.py`.

---

### B5. Bell button in PortalLayout top bar does nothing `[high]`

**File:** `frontend/src/components/portal/PortalLayout.jsx:42`  
**Problem:** The bell icon `<button>` in the top bar has no `onClick` handler. Clicking it does nothing.

**Fix:** Add `onClick={() => navigate("/portal/notices")}` (import `useNavigate`) or replace with `<Link to="/portal/notices">`. Optionally show the unread count badge (same logic already in Sidebar).

---

### B6. MinIO download fails — Axios blob fetch vs. cross-origin presigned redirect `[high]`

**Files:** `frontend/src/pages/portal/ResourceHub.jsx:327-333`, `frontend/src/pages/portal/MyRepository.jsx:67-72`  
**Problem:** `resourcesApi.download()` fetches with `responseType: "blob"` via Axios. For MinIO, the backend returns a `302` redirect to a presigned URL at `http://localhost:9000/...` (different port = different origin). Axios follows the redirect, but MinIO's default CORS policy does not allow cross-origin requests from `localhost:80`. The download silently fails with a "Download failed" toast.

**Fix option A (simple):** Return the presigned URL as JSON from the backend (`{ url: "..." }`) instead of a 302 redirect. Frontend does `window.open(url, "_blank")` or creates a temporary `<a href>` with the URL.  
**Fix option B:** Configure MinIO CORS to allow `GET` from the frontend origin.

---

### B7. Admin password reset sends password as URL query parameter `[high]`

**File:** `frontend/src/lib/api.js:118`  
**Problem:** `api.post(..., null, { params: { new_password: newPassword } })` — the new password is sent as a URL query parameter (`?new_password=...`). This appears in server access logs, browser history, and any HTTP proxy logs. It is a security issue.

**Fix:** Change the backend endpoint to accept the password in the request body (e.g. `{ "new_password": "..." }`), not as a query param. Update `api.js` to pass it as `api.post(..., { new_password })`.

---

### B8. `/portal/admin` missing from `routeTitles` — wrong top-bar heading `[medium]`

**File:** `frontend/src/components/portal/PortalLayout.jsx:9-18`  
**Problem:** The `routeTitles` map doesn't include `/portal/admin`. When on the Admin Panel page, the top bar shows "Portal" instead of "Admin Panel".

**Fix:** Add `"/portal/admin": "Admin Panel"` to the `routeTitles` object.

---

### B9. No "Edit" button for notices in NoticeBoard `[high]`

**File:** `frontend/src/pages/portal/NoticeBoard.jsx`  
**Problem:** Users who can create notices can also edit them (`PATCH /api/notices/{id}` exists), but the NoticeBoard UI only shows a delete button. There is no way to edit a notice's title, body, category, or pinned state after posting.

**Fix:** Add an edit button (pencil icon) that opens an inline edit form or a modal pre-filled with the notice. Wire to `noticesApi.update(id, data)`. Gate by `canCreate` (same roles that can create can edit their own).

---

### B10. No edit/delete for projects in ResearchGroupSpace `[high]`

**File:** `frontend/src/pages/portal/ResearchGroupSpace.jsx` (projects tab)  
**Problem:** The Projects tab lists project cards with name and status badge but has no Edit or Delete button, despite the backend having `PATCH /api/projects/{id}` and `DELETE /api/projects/{id}`.

**Fix:** Add Edit (pencil) and Delete (trash) buttons on each project card, gated by `canManage`. Edit opens a modal pre-filled with the project form. Delete prompts confirmation.

---

### B11. No faculty/alumni extension profile editor in MyProfile `[high]`

**File:** `frontend/src/pages/portal/MyProfile.jsx`  
**Problem:** `PUT /me/faculty` and `PUT /me/alumni` endpoints exist and work, but MyProfile has no tab or section that allows Faculty/CIR Head users to edit their department, designation, office, research interests, or joining year; or Alumni to edit their graduation year, company, and current position. These fields show on the public profile page but can never be set via the UI.

**Fix:** Add a "Faculty Details" tab (for Faculty/CIR Head) or "Career" tab (for Alumni) in MyProfile that renders an editable form wired to the respective PUT endpoints.

---

### B12. No download button in ResearchGroupSpace "Resources" tab `[medium]`

**File:** `frontend/src/pages/portal/ResearchGroupSpace.jsx` (resources tab, line ~310)  
**Problem:** The resources tab shows resource titles and upload dates but has no Download button. Users must navigate to Resource Hub to download group-specific files.

**Fix:** Add a Download button to each resource row, reusing the same `handleDownload` logic from ResourceHub (also depends on B6 for MinIO).

---

### B13. Notification preferences in Settings don't persist `[medium]`

**File:** `frontend/src/pages/portal/Settings.jsx:39-43`  
**Problem:** The notification preference toggles (`newNotices`, `monthlyReminders`, `groupActivity`) are pure local React state. They reset to defaults on every page reload and are never sent to the backend.

**Fix (minimal):** Add a `notification_prefs` JSONB column to `users` (new migration). `PATCH /api/profile/me` already accepts arbitrary profile fields — add `notification_prefs` to `ProfileUpdate`. Store and return via `UserOut`. Or defer: clearly label the toggles as "coming soon" to avoid user confusion.

---

### B14. `GET /api/news` has no `category` filter — docs wrong `[medium]`

**File:** `backend/app/routers/news.py:16-28`, `docs/07-api.md:142`  
**Problem:** The API reference documents `GET /api/news?category=<category>` as a filter parameter, but `list_news()` only accepts `skip` and `limit`. The `RecentNews.jsx` page loads 50 articles and filters client-side. This breaks if there are more than 50 total articles.

**Fix:** Add `category: Annotated[str | None, Query()] = None` to `list_news()` and add `.where(NewsArticle.category == category)` when set. Update `api.js` (`newsApi.list`) to accept `category`. Optionally update `RecentNews.jsx` to pass the filter to the API instead of filtering client-side.

---

### B15. Research Group Lead cannot remove members from their own group `[medium]`

**File:** `frontend/src/pages/portal/ResearchGroupSpace.jsx:15`  
**Problem:** `CAN_REMOVE = ["CIR Head", "Admin"]` — Research Group Leads can invite members but not remove them. If a Lead accidentally invites the wrong person, they cannot fix it. Only CIR Head / Admin can remove.

**Fix (if intentional, document it):** If this is a constitutional design decision (only CIR Head can expel), add a comment and a UI message ("Contact CIR Head to remove members"). If not intentional, add `"Research Group Lead"` to `CAN_REMOVE` and mirror the `assert_group_scope` check.

---

### B16. MC portfolio leads see "No research group" in Research Group Space `[medium]`

**File:** `frontend/src/pages/portal/ResearchGroupSpace.jsx:147-149`  
**Problem:** Portfolio leads (Events Lead, Treasurer, etc.) have no `research_group_id` set. When they visit Research Group Space, they see the "No research group assigned" empty state. MC members should either be directed to a different page or the page should explain they are not research group members.

**Fix (minimal):** Detect `role === "Management Committee"` and show a tailored message: "Management Committee members do not belong to research groups. Visit the Notice Board or Resource Hub." with quick links.

---

### B17. Contact form is a fake send — nothing is actually sent `[low]`

**File:** `frontend/src/pages/public/Contact.jsx:12-19`  
**Problem:** The contact form `handleSubmit` uses `setTimeout(..., 800)` to simulate a network call. No email is sent, no data is stored. The success toast is fake.

**Fix:** Add a `POST /api/contact` endpoint (no auth required) that stores the message in a `contact_messages` table and optionally emails the admin. Or wire to a third-party form service (e.g. Formspree). Until fixed, the form should show a disclaimer ("This form is currently not active — please email robita@iiita.ac.in directly") instead of a fake success.

---

## 1. Authentication & Account Management

### ~~1.1 Password change (Settings page)~~ ✅
Done — `POST /api/auth/change-password` wired. Settings page form functional.

### ~~1.2 Password reset / forgot password~~ ✅ (partial — see B4)
Done — endpoints, token table, and `/reset-password` page implemented. Bug B4: reset URL hardcodes `http://localhost`.

### ~~1.3 Transactional email~~ ✅
Done — `aiosmtplib` helper in `backend/app/email.py`. Graceful no-op when SMTP not configured.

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

### 2.1 Figma redesign implementation `[medium]`
**Current**: UI uses the original dark theme but spacing, component polish, and visual hierarchy still match the initial scaffold, not the Figma brief.
**Fix**: Once Figma designs are shared (brief is in `docs/figma-design-brief.md`), implement the redesigned component library and page layouts. Priority order from the brief: Design System → Layouts → Home → Dashboard → remaining pages.

### ~~2.2 Settings page — password change UI~~ ✅
Done — change-password form wired to API; shows ERP notice for non-local accounts.

### ~~2.3 Global search bar~~ ✅
Done — `GET /api/search?q=` (websearch_to_tsquery); sidebar search with debounce + dropdown results.

### ~~2.4 Pagination UI~~ ✅
Done — "Load more" added to Notice Board and Resource Hub.

### ~~2.5 Remove remaining static data files~~ ✅ (partial)
Done for Mentors and ManagementCommittee pages (now live API). `gallery.js`, `academics.js`, `societyActivities.js`, `navLinks.js` remain static by design.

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

### ~~4.1 Background job queue~~ ✅
Done — arq worker + Redis; email dispatch uses arq; nightly member_count reconcile job.

### ~~4.2 CI/CD pipeline~~ ✅
Done — `.github/workflows/ci.yml` runs pytest + ESLint + Vite build on PRs.

### ~~4.3 Automated DB backups~~ ✅
Done — `backup` service in docker-compose: daily pg_dump → `/backups/`, 30-day retention.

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

### ~~5.1 Events / seminar management~~ ✅
Done — `events` table, `/api/events` CRUD, Dashboard "Upcoming" section wired.

### ~~5.2 Publication import from DOI~~ ✅
Done — `GET /api/publications/import-doi?doi=` using CrossRef; "Import" input in MyProfile.

### ~~5.3 Research group publication page~~ ✅
Done — `/research-groups/:groupId/publications` page, grouped by year, linked from ResearchGroups list.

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

## Priority Summary (updated 2026-05-29)

### ~~Wave 0 — Immediate bugs~~ ✅ All 17 fixed (Session 4)

All B1–B17 items resolved. See Session 4 completed table above for details.

### Remaining tracked work

| Wave | Items | Est. effort |
|---|---|---|
| **Wave 2** — frontend polish | 2.1 Figma redesign impl · 2.8 mobile audit | ~3–5 days |
| **Wave 3** — infra hardening | 4.4 Redis caching · 4.5 log aggregation · 4.6 monitoring | ~2 days |
| **Anytime** | 1.4 SSO · 1.6–1.7 token hardening · 2.6–2.9 UX polish · 3.2–3.4 storage features · 6.1–6.4 tech debt | ongoing |
| **Low priority** | 2.10–2.11 dark mode/PWA · 5.4 BibTeX · 6.2 UUID PKs | backlog |

---

## Dependency Map

```
withCredentials fix (B1)
    └── token auto-refresh (B2)
    └── logout calls backend (B3)

FRONTEND_BASE_URL env var (B4)
    └── password-reset email links work in production

MinIO download fix (B6)
    └── download button in ResearchGroupSpace (B12)

email service ✅ (1.3)
    └── password reset ✅ (1.2)   [but B4 still needs fixing]
    └── member invite notifications
    └── notice digest

job queue ✅ (4.1)
    └── email async ✅ (1.3)
    └── thumbnail gen (3.3)

full-text search ✅ (2.3 / 3.1)
    └── global search bar ✅ (2.3)

CI/CD ✅ (4.2)
    └── offline build long-term fix (4.7)
```
