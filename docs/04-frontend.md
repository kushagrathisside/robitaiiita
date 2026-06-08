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
| `/research` | Research (mock project data, Ongoing/Completed tabs, lab equipment) |
| `/research-groups` | Research Groups (live API) |
| `/research-groups/:groupId/publications` | Group Publications (live API) |
| `/members/mentors` | Mentors (live API — `GET /api/public/mentors`) |
| `/members/students` | Students (live API) |
| `/members/students/:id` | Member Profile (live API) |
| `/robita/about` | About Robita Society (static) |
| `/robita/activities` | Society Activities (static) |
| `/robita/committee` | Management Committee (live API — `GET /api/public/committee`) |
| `/elections` | Elections (static placeholder — "To Be Declared" status + timeline) |
| `/conduct` | Code of Conduct (CMS-backed via `page_content` slug `conduct`) |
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
| `/portal/hot-topics` | Hot Topics feed (posts, 3 reaction types, comment threads) |
| `/portal/assets` | Asset Registry (lab hardware CRUD, write-gated to Lab Assistant+) |
| `/portal/documents` | Document Registry (institutional docs, optional file attachment) |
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
| `assetApi` | list, get, create, update, delete |
| `documentApi` | list, upload, download, delete |
| `hotTopicsApi` | list, get, create, update, delete, react, listComments, addComment, deleteComment |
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

**AdminPanel** — User management table (create user, edit role/status). Roles include the new Lab Assistant. CMS content editor: lists all `page_content` blocks by section, inline textarea edit (includes the Code of Conduct `conduct` block).

**Asset Registry** — 2-column card grid of lab equipment and institutional hardware. Write operations (add/edit/delete) visible only to Lab Assistant, CIR Head, and Admin. All logged-in users can browse.

**Document Registry** — Institutional documents (SOPs, policies, minutes, etc.). Optional file attachment. Upload gated to Management Committee and above. Download available to all logged-in users.

**Hot Topics** — Social feed for ideas and proposals. Post, react (👍 Support / 🤝 Collaborate / 💡 Interesting), and comment. Reaction toggle is optimistic-updated. Moderators and above can delete any post or comment.

**ResetPassword** — reads `?token=` from URL, calls `POST /api/auth/reset-password`. No login required.

**GroupPublications** (`/research-groups/:groupId/publications`) — fetches all group members then their publications in parallel; renders grouped by year.

**Contact** — contact form wired to `POST /api/public/contact`. Embeds an OpenStreetMap iframe for IIIT Allahabad (no API key required).

**Navbar** — links with `external: true` in `navLinks.js` are rendered as `<a target="_blank">` (not `<Link>`). Currently: Workshop → `https://cir.iiita.ac.in/`.

---

## Static vs Live Data

All portal pages use the live API. Static `src/data/*.js` files were deleted in migration Wave 2. Remaining static data files:

| File | Why static |
|---|---|
| `data/navLinks.js` | Navigation config — changes with code |
| `data/academics.js` | Programme curriculum — editorial, changes rarely |
| `data/gallery.js` | Photo gallery — no DB table yet |
| `data/societyActivities.js` | Society history — editorial |
