# Frontend — Module Reference

## Stack

- **React 19** with functional components and hooks
- **Vite 8** build tool (rolldown bundler)
- **React Router v7** for client-side routing
- **Tailwind CSS** (dark theme, custom design tokens)
- **Axios** for API calls (`src/lib/api.js`)
- **Lucide React** for icons throughout

---

## Design Tokens

All defined in `tailwind.config.js` and mirrored as CSS custom properties in `index.css`:

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#0A0F1E` | Page backgrounds |
| `surface` | `#111827` | Cards, panels, sidebar |
| `border` | `#1F2937` | All dividers |
| `accent` | `#00C9A7` | CTAs, active states, interactive elements |
| `light` | `#F9FAFB` | Primary text |
| `muted` | `#6B7280` | Secondary text, labels |

Fonts: **Space Grotesk** (headings, `.font-heading`) and **Inter** (body).

---

## Routing (`src/App.jsx`)

### Public routes (wrapped in `<Layout>` — Navbar + Footer)
| Path | Page |
|---|---|
| `/` | Home (live groups + news preview) |
| `/academics` | Academics |
| `/research` | Research (lab equipment + static project list) |
| `/research-groups` | Research Groups (live API) |
| `/research-groups/:groupId/publications` | Group Publications (live API) |
| `/members/mentors` | Mentors (static) |
| `/members/students` | Students (live API) |
| `/members/students/:id` | Member Profile (live API) |
| `/robita/about` | About Robita Society (static) |
| `/robita/activities` | Society Activities (static) |
| `/robita/committee` | Management Committee (static) |
| `/gallery` | Gallery (static) |
| `/news` | Recent News (live API) |
| `/news/:id` | News Detail (live API) |
| `/contact` | Contact |
| `/reset-password` | Reset Password (`?token=<raw>` URL param) |

### Portal routes (wrapped in `<PortalLayout>` — requires authentication)
| Path | Page |
|---|---|
| `/portal/dashboard` | Dashboard (live events, notices, group) |
| `/portal/resources` | Resource Hub (upload/download/search, load-more) |
| `/portal/repository` | My Repository (own uploads) |
| `/portal/research-group` | Research Group Space (5 tabs, all live) |
| `/portal/people` | People Directory (live, load-more) |
| `/portal/notices` | Notice Board (read tracking, delete, load-more) |
| `/portal/profile` | My Profile (pubs/achievements, DOI import) |
| `/portal/settings` | Settings (change password, ERP banner) |
| `/portal/admin` | Admin Panel (user management + CMS editor) |

`<PortalLayout>` redirects unauthenticated users to `/`.

---

## Authentication (`src/context/AuthContext.jsx`)

- `login(email, password)` — calls `POST /api/auth/login`, sets access token in memory, loads `GET /api/auth/me`
- `logout()` — clears token from memory
- `isAuthenticated` — derived from whether `user` state is set
- Access token stored in a **module-level variable** (not localStorage — XSS-inaccessible)
- On `auth:expired` window event (dispatched by the Axios 401 interceptor), user state is cleared
- **Mock mode**: when `VITE_API_URL` is not set, `login()` sets a hardcoded mock user (offline dev)

---

## API Client (`src/lib/api.js`)

Axios client configured with:
- `baseURL = VITE_API_URL || "http://localhost:8000"`
- Request interceptor: injects `Authorization: Bearer <token>`
- Response interceptor: dispatches `auth:expired` on 401

Exported API module groups:

| Export | Endpoints covered |
|---|---|
| `authApi` | login, me, changePassword, forgotPassword, resetPassword |
| `profileApi` | get, updateMe, uploadAvatar, faculty/alumni extension |
| `publicationsApi` | list, create, update, delete |
| `achievementsApi` | list, create, update, delete |
| `projectsApi` | list, create, update, delete, addMember, removeMember |
| `groupUpdatesApi` | list, create, update |
| `eventsApi` | list, create, update, delete |
| `pageContentApi` | list, get, update |
| `noticesApi` | list, create, update, delete, markRead, markUnread |
| `resourcesApi` | list, upload, download, delete |
| `newsApi` | list, get, create, update, delete |
| `membersApi` | list, invite, remove |
| `researchGroupsApi` | list, get, update |
| `adminApi` | listUsers, createUser, updateUser, resetPassword |
| `searchApi` | search |
| `avatarUrl(path)` | Resolves storage key to `/api/files/<key>` URL |

---

## Sidebar (`src/components/portal/Sidebar.jsx`)

- Collapsible (240px ↔ 64px icon-only)
- **Search bar** with 300ms debounce → calls `GET /api/search` → shows categorised dropdown results (member/resource/notice/news)
- **Live unread badge** on Notice Board — fetched from `/api/notices` on mount
- **Admin Panel** link appears only for CIR Head and Admin roles
- Avatar shown from `/api/files/` endpoint

---

## Pages — notable implementation details

**Dashboard** — fetches notices, resources count, group, and upcoming events in parallel. Events panel replaces the old hardcoded "Upcoming" section.

**Notice Board** — server-side read tracking (`POST /api/notices/:id/read`). Hover-reveal delete button for owners and elevated roles. Load-more pagination (15/page).

**Resource Hub** — multipart file upload to `POST /api/resources`. Load-more pagination (20/page). Download triggers blob URL download.

**Research Group Space** — all 5 tabs (Overview, Projects, Members, Updates, Resources) wired to live API. Projects and monthly updates fully CRUD-capable.

**MyProfile** — publications and achievements managed separately via `/api/publications` and `/api/achievements`. DOI import: paste a DOI → CrossRef prefill → confirm → save.

**Settings** — Shows `auth_provider` badge. Password form visible only when `auth_provider === 'local'`. ERP accounts see an informational banner.

**AdminPanel** — User management table (create user, edit role/status). CMS content editor: lists all `page_content` blocks by section, inline textarea edit.

**ResetPassword** — reads `?token=` from URL, calls `POST /api/auth/reset-password`. No login required.

**GroupPublications** (`/research-groups/:groupId/publications`) — fetches all group members then their publications in parallel; renders grouped by year.

---

## Static vs Live Data

All portal pages use the live API. Static `src/data/*.js` files were deleted in migration Wave 2. Remaining static data files:

| File | Why static |
|---|---|
| `data/navLinks.js` | Navigation config — changes with code |
| `data/academics.js` | Programme curriculum — editorial, changes rarely |
| `data/gallery.js` | Photo gallery — no DB table yet |
| `data/mentors.js` | Faculty list — no CRUD UI yet (use admin panel) |
| `data/managementCommittee.js` | MC list — same as above |
| `data/societyActivities.js` | Society history — editorial |
