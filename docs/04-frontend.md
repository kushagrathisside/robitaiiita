# Frontend — Module Reference

## Stack

- **React 18** with functional components and hooks throughout
- **Vite** for dev server + production build
- **React Router v6** for client-side routing (no page reloads)
- **Axios** as the HTTP client (`src/lib/api.js`)
- Dark theme CSS (no Tailwind, custom CSS modules / inline styles)

---

## Routing (`src/App.jsx`)

Two layout trees:

```
<Layout>                     (public navbar + footer)
  /                          Home
  /academics                 Academics
  /research                  Research overview
  /research-groups           Research groups listing
  /members/mentors           Faculty mentors
  /members/students          Student directory
  /members/students/:id      Individual student profile
  /robita/about              About the society
  /robita/activities         Society activities
  /robita/committee          Management committee
  /gallery                   Photo gallery
  /news                      News listing
  /news/:id                  News article detail
  /contact                   Contact page

<PortalLayout>               (sidebar + portal chrome, requires login)
  /portal/dashboard          Dashboard with stats + recent notices
  /portal/resources          Resource hub (browse + upload files)
  /portal/repository         Personal document repository
  /portal/research-group     Research group detail + member management
  /portal/people             People directory
  /portal/notices            Notice board
  /portal/profile            My profile editor
  /portal/settings           Account settings

*                            NotFound (404)
```

---

## Authentication (`src/context/AuthContext.jsx`)

`AuthProvider` wraps the entire app. It provides:

```js
const { user, login, logout, isAuthenticated, loading, error } = useAuth();
```

**Offline dev mode**: if `VITE_API_URL` is not set, `USE_MOCK = true` and `login()` immediately sets a hardcoded `MOCK_USER` without touching the API. Useful for pure frontend work.

**Token lifecycle**:
1. `login()` → calls `POST /api/auth/login`, gets `access_token`, then calls `GET /api/auth/me` to load the full user object.
2. `setAccessToken(token)` stores the access token in a module-level variable in `api.js` (not `localStorage`).
3. Axios request interceptor attaches `Authorization: Bearer <token>` to every request.
4. Axios response interceptor clears the token and fires `auth:expired` event on any 401.
5. `AuthContext` listens for `auth:expired` and sets `user = null` (forces re-login UI).

The refresh token flow (`POST /api/auth/refresh`) is handled server-side via the HttpOnly cookie — the frontend never sees or manages the refresh token.

---

## API Client (`src/lib/api.js`)

All API calls go through a single Axios instance (`api`) with `baseURL = VITE_API_URL || "http://localhost:8000"`.

Domain-specific API modules:

| Export | Endpoints used |
|---|---|
| `authApi` | `/api/auth/login`, `/api/auth/me` |
| `membersApi` | `/api/members` (list, invite, remove) |
| `profileApi` | `/api/profile/:id`, `/api/profile/me`, `/api/profile/me/avatar` |
| `researchGroupsApi` | `/api/research-groups`, `/api/research-groups/:id` |
| `noticesApi` | `/api/notices` (list, mark-read) |
| `resourcesApi` | `/api/resources` (list, upload, download) |
| `newsApi` | `/api/news`, `/api/news/:id` |

`avatarUrl(avatarPath)` converts a backend storage key to a browser-accessible URL.

---

## Components

### Layout (`src/components/layout/`)

| Component | Purpose |
|---|---|
| `Layout.jsx` | Public wrapper — renders `<Navbar>`, `<Outlet>`, `<Footer>` |
| `Navbar.jsx` | Top navigation bar with links from `src/data/navLinks.js`; collapses on mobile |
| `Footer.jsx` | Site footer |

### Portal (`src/components/portal/`)

| Component | Purpose |
|---|---|
| `PortalLayout.jsx` | Portal wrapper — renders `<Sidebar>` + `<Outlet>`; redirects to login if not authenticated |
| `Sidebar.jsx` | Left nav for portal pages |
| `DashboardCard.jsx` | Stat card used on the Dashboard page |
| `NoticeCard.jsx` | Individual notice display in the Notice Board |

### UI Primitives (`src/components/ui/`)

| Component | Purpose |
|---|---|
| `Avatar.jsx` | User avatar with fallback initials |
| `Badge.jsx` | Colored role/status badge |
| `Button.jsx` | Styled button (variants: primary, secondary, ghost, danger) |
| `Card.jsx` | Content card container |
| `Modal.jsx` | Dialog/modal overlay |
| `PageHero.jsx` | Full-width hero banner for public pages |
| `SectionHeader.jsx` | Section title with optional subtitle |
| `Skeleton.jsx` | Loading placeholder |
| `Toast.jsx` | Toast notification system (ToastProvider + useToast hook) |

---

## Hooks (`src/hooks/`)

`usePermission.js` — returns `{ can(permission) }` based on the current user's role from `AuthContext`. Mirrors the backend `ROLE_PERMISSIONS` matrix in JS so the UI can show/hide controls without an API round-trip.

---

## Static Data (`src/data/`)

JSON/JS files used as offline fallbacks and for static content:

| File | Used by |
|---|---|
| `researchGroups.js` | ResearchGroups page (falls back if API unavailable) |
| `members.js` | Students page |
| `mentors.js` | Mentors page |
| `managementCommittee.js` | ManagementCommittee page |
| `news.js` | RecentNews page fallback |
| `notices.js` | NoticeBoard page fallback |
| `portalResources.js` | ResourceHub page fallback |
| `researchProjects.js` | Research page |
| `academics.js` | Academics page |
| `societyActivities.js` | SocietyActivities page |
| `gallery.js` | Gallery page |
| `navLinks.js` | Navbar link tree |

---

## Portal Pages (`src/pages/portal/`)

| Page | API calls | Features |
|---|---|---|
| `Dashboard.jsx` | `/api/notices`, `/api/auth/me` | Stats cards, recent notices, quick links |
| `NoticeBoard.jsx` | `/api/notices` | Filterable notice list, pinned-first, mark-read |
| `ResourceHub.jsx` | `/api/resources` | Browse + filter resources; upload form (role-gated) |
| `MyRepository.jsx` | `/api/resources?uploaded_by_id=me` | Personal uploaded files |
| `ResearchGroupSpace.jsx` | `/api/research-groups/:id`, `/api/members` | Group detail, member roster, invite form (role-gated) |
| `PeopleDirectory.jsx` | `/api/members` | Searchable member directory |
| `MyProfile.jsx` | `/api/profile/me` | Edit bio, skills, publications, avatar upload |
| `Settings.jsx` | — | Account settings (password change stub) |

---

## Public Pages (`src/pages/public/`)

All 13 public pages are statically served through nginx and use either static data files or unauthenticated API calls.

| Page | Notes |
|---|---|
| `Home.jsx` | Landing page with hero, highlights |
| `Research.jsx` | Research overview |
| `ResearchGroups.jsx` | Lists all 6 groups via `researchGroupsApi.list()` |
| `Students.jsx` | Student directory |
| `MemberProfile.jsx` | Individual profile via `profileApi.get(id)` |
| `Mentors.jsx` | Faculty mentors |
| `AboutSociety.jsx` | About CIR |
| `SocietyActivities.jsx` | Events and activities |
| `ManagementCommittee.jsx` | Current MC members |
| `Academics.jsx` | Academic programs |
| `Gallery.jsx` | Photo gallery |
| `RecentNews.jsx` | News listing via `newsApi.list()` |
| `NewsDetail.jsx` | Article detail via `newsApi.get(id)` |
| `Contact.jsx` | Contact information |

---

## Build Output

`frontend/dist/` contains the production build (Vite). In the Docker setup, nginx serves it directly. The build is injected with `VITE_API_URL=/api` so all API calls go to the same origin, eliminating CORS in production.
