# Architecture

## Service Topology

```
                     ┌─────────────────────────────────────────┐
                     │              Docker Network              │
                     │              (robita_net)                │
                     │                                          │
 Browser ──HTTP──► nginx :80/:443                               │
                     │     ├── /api/*  ──► backend :8000        │
                     │     ├── /uploads/  (local storage only)  │
                     │     └── /*       ──► React SPA (dist/)   │
                     │                          │               │
                     │                     backend              │
                     │                     FastAPI/Uvicorn       │
                     │                          │               │
                     │                     ┌────┴────┐          │
                     │                     │   db    │          │
                     │                     │ Postgres│          │
                     │                     │  :5432  │          │
                     │                     └─────────┘          │
                     │                          │               │
                     │                     ┌────┴────┐          │
                     │                     │  minio  │          │
                     │                     │  :9000  │          │
                     │                     └─────────┘          │
                     └─────────────────────────────────────────┘
```

In **development** (`docker-compose.yml`), each service is also bound to a host port for direct inspection:
- `db` → `localhost:5433` (host postgres may occupy 5432)
- `minio` → `localhost:9000` (API), `localhost:9001` (console)
- `backend` → `localhost:8000`
- `frontend` → `localhost:80`

---

## Request Flow

### Unauthenticated (public pages)

```
Browser → nginx :80 → React SPA (all routes resolved client-side)
Browser → nginx :80 → /api/research-groups → FastAPI → Postgres
```

Public API endpoints (`/api/research-groups`, `/api/news`, `/api/profile/{id}`) do not require a JWT.

### Authenticated (portal)

```
1. POST /api/auth/login  (form: username, password)
   ├── Backend verifies bcrypt hash
   ├── Creates refresh_token row (SHA-256 hash stored, raw value in cookie)
   ├── Sets HttpOnly Secure SameSite=Strict cookie on /api/auth path
   └── Returns { access_token: "eyJ..." }

2. Frontend stores access_token in memory (_accessToken in api.js — never localStorage)
   Every subsequent request: Authorization: Bearer <access_token>

3. When access_token expires (15 min default):
   POST /api/auth/refresh  (cookie sent automatically)
   ├── Backend validates cookie hash, revokes old row
   ├── Issues new refresh_token row + cookie (rotation)
   └── Returns new access_token
```

---

## Module Responsibilities

| Module | Responsibility |
|---|---|
| `app/config.py` | Single source of truth for all settings. Loaded once via `pydantic-settings`. Fails at startup if `SECRET_KEY` is the dev default. |
| `app/database.py` | Creates the async SQLAlchemy engine (asyncpg) with pool tuning. Provides `get_db()` dependency. |
| `app/models/` | ORM table definitions. Mirror the Alembic migrations. |
| `app/schemas/` | Pydantic models for request validation and response serialization. Decoupled from ORM models. |
| `app/routers/` | One file per domain. Each router owns its CRUD logic, calls RBAC helpers, then delegates storage/audit. |
| `app/rbac.py` | Declarative permission matrix (`ROLE_PERMISSIONS`). Helper functions (`assert_permission`, `assert_group_scope`, `assert_owner_or_elevated`). |
| `app/dependencies.py` | `get_current_user` (JWT → User lookup), `hash_password`/`verify_password` (direct bcrypt), `require(Permission)` factory. |
| `app/storage.py` | `LocalStorage` (local disk) or `S3Storage` (MinIO). Backend selected at import time based on `S3_ENDPOINT` env var. |
| `app/audit.py` | `log_action()` — appends to `audit_log` table inside the caller's DB session so it commits atomically. |
| `app/limiter.py` | Single `Limiter` instance shared across all routers (avoids duplicate state registration). |
| `app/main.py` | App factory: registers middleware, routers, health endpoints, authenticated static file server. |

---

## Key Design Decisions

### Why asyncpg over psycopg3?
asyncpg is a pure-async PostgreSQL driver with mature SQLAlchemy integration and proven performance. psycopg3 was still maturing at build time. Alembic (sync) uses `psycopg2-binary` via `DATABASE_URL_SYNC` — both coexist without conflict.

### Why not store the refresh token raw value?
Storing the raw token in the DB would mean a DB read exposes the secret. Instead, SHA-256 of the raw UUID is stored. A DB breach leaks only hashes, not tokens that can immediately be used.

### Why direct `bcrypt` instead of `passlib`?
`passlib 1.7.4` accesses `bcrypt.__about__.__version__`, which was removed in `bcrypt 5.x`. This caused a silent verification failure. Direct use of `bcrypt.hashpw` / `bcrypt.checkpw` bypasses the compatibility shim entirely.

### Why denormalize `members.name`?
The `members` table is a group roster snapshot. It stores `name` and `email` so that the roster is queryable without joining `users`. A `_sync_member_name` call in the profile update path keeps it current.

### Why is `member_count` on `research_groups` a stored integer?
Avoids a `COUNT(*)` subquery on every group listing. Adjusted atomically by `_adjust_member_count()` in the members router at invite/remove time. `max(0, ...)` guards against races that would produce negative counts.

### Why are `publications` and `achievements` JSON (not JSONB)?
They were defined as `JSON` in migration 0001. `JSONB` would enable GIN indexing for fast JSON path queries — noted in migration 0002 as a future upgrade. No full-text search on these fields is currently needed.

### Why `values_callable` on the SQLAlchemy Enum?
PostgreSQL stores the raw string values (`"Student"`, `"Research Group Lead"`, etc.). SQLAlchemy's default is to store the Python enum's `.name` attribute (`student`, `research_group_lead`). `values_callable=lambda obj: [e.value for e in obj]` forces it to use `.value`, matching what the migration created.

### Storage backend selection
`storage.py` auto-selects at import time: if `S3_ENDPOINT` is set, use `S3Storage`; otherwise `LocalStorage`. No branching in router code — routers call `storage.put/delete/url` uniformly.

### Access token in memory, not localStorage
`_accessToken` in `api.js` is a module-level variable in the JS runtime. It survives page navigation within a tab but is gone on hard refresh — forcing a `/api/auth/refresh` call. This protects against XSS reading localStorage.
