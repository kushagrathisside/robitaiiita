# Database — Schema & Migrations

## Connection

- **Driver (runtime)**: `asyncpg` — pure-async PostgreSQL client
- **Driver (Alembic)**: `psycopg2-binary` — synchronous, used only for migration execution
- **ORM**: SQLAlchemy 2.0 with `create_async_engine`

Connection pool settings (`database.py`):

| Setting | Value | Reason |
|---|---|---|
| `pool_size` | 10 | Base pool of persistent connections |
| `max_overflow` | 20 | Burst capacity (up to 30 total) |
| `pool_timeout` | 30s | How long to wait for a free connection |
| `pool_recycle` | 1800s | Recycle connections every 30 min to avoid stale sockets |
| `pool_pre_ping` | true | Issue `SELECT 1` before using a connection from the pool |

---

## Schema

### `users`

The central identity table. One row per registered user.

```sql
CREATE TABLE users (
    id                VARCHAR(36) PRIMARY KEY,          -- UUID
    name              VARCHAR(128) NOT NULL,
    email             VARCHAR(256) NOT NULL UNIQUE,
    hashed_password   VARCHAR(256) NOT NULL,
    role              userrole NOT NULL DEFAULT 'Student',
    batch             VARCHAR(10),                      -- e.g. "2023"
    program           VARCHAR(256),
    research_group_id VARCHAR(36),                      -- soft FK → research_groups.id
    is_active         BOOLEAN NOT NULL DEFAULT true,
    joined_date       TIMESTAMPTZ DEFAULT now(),
    updated_at        TIMESTAMPTZ DEFAULT now(),
    -- Profile fields
    bio               TEXT,
    avatar_path       VARCHAR(512),                     -- storage key, not a URL
    skills            VARCHAR[],                        -- PostgreSQL ARRAY
    github_url        VARCHAR(256),
    linkedin_url      VARCHAR(256),
    portfolio_url     VARCHAR(256),
    publications      JSON,                             -- [{title, venue, year, url, authors}]
    achievements      JSON                              -- [{title, date, description}]
);
```

The `userrole` enum is a native PostgreSQL type:
```sql
CREATE TYPE userrole AS ENUM (
    'Student', 'Research Group Lead', 'Management Committee',
    'President', 'Moderator', 'Admin'
);
```

### `research_groups`

```sql
CREATE TABLE research_groups (
    id           VARCHAR(36) PRIMARY KEY,
    name         VARCHAR(128) NOT NULL UNIQUE,
    short_name   VARCHAR(16) NOT NULL,
    domain       VARCHAR(128) NOT NULL,
    description  TEXT NOT NULL,
    supervisor   VARCHAR(128) NOT NULL,
    lead_id      VARCHAR(36),                   -- denormalized from users
    lead_name    VARCHAR(128),
    lead_batch   VARCHAR(10),
    member_count INTEGER DEFAULT 0,             -- denormalized, maintained by members router
    tags         VARCHAR[],
    status       VARCHAR(32) DEFAULT 'active',
    formed       VARCHAR(10),                   -- e.g. "2021"
    created_at   TIMESTAMPTZ DEFAULT now(),
    updated_at   TIMESTAMPTZ DEFAULT now()
);
```

### `members`

Roster snapshot — one row per (user, group) membership. Denormalized for fast group roster queries.

```sql
CREATE TABLE members (
    id                  VARCHAR(36) PRIMARY KEY,
    user_id             VARCHAR(36),            -- FK → users.id (SET NULL on delete)
    name                VARCHAR(128) NOT NULL,
    email               VARCHAR(256) NOT NULL,
    program             VARCHAR(256),
    batch               VARCHAR(10),
    research_group_id   VARCHAR(36),            -- FK → research_groups.id (CASCADE on delete)
    role                VARCHAR(64) DEFAULT 'Student',
    joined_date         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT now(),
    UNIQUE (user_id, research_group_id)         -- no duplicate membership
);
```

### `notices`

```sql
CREATE TABLE notices (
    id              VARCHAR(36) PRIMARY KEY,
    title           VARCHAR(256) NOT NULL,
    body            TEXT NOT NULL,
    posted_by       VARCHAR(128) NOT NULL,      -- denormalized name
    posted_by_id    VARCHAR(36),                -- FK → users.id (SET NULL on delete)
    posted_by_role  VARCHAR(64) NOT NULL,
    category        VARCHAR(32) NOT NULL,       -- e.g. "academic", "event"
    pinned          BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);
```

### `resources`

```sql
CREATE TABLE resources (
    id                  VARCHAR(36) PRIMARY KEY,
    title               VARCHAR(256) NOT NULL,
    description         TEXT,
    resource_type       VARCHAR(32) NOT NULL,   -- "lecture", "paper", "lab", "other"
    file_type           VARCHAR(16) NOT NULL,   -- extension without dot, e.g. "pdf"
    file_path           VARCHAR(512) NOT NULL,  -- storage key (e.g. "resources/<uuid>.pdf")
    file_size_bytes     INTEGER,
    semester            VARCHAR(10),
    year                VARCHAR(10),
    uploaded_by_id      VARCHAR(36) NOT NULL,   -- FK → users.id (RESTRICT on delete)
    uploaded_by_name    VARCHAR(128) NOT NULL,
    research_group_id   VARCHAR(36),
    created_at          TIMESTAMPTZ DEFAULT now()
);
```

`RESTRICT` on delete means you cannot delete a user who has uploaded files — forces cleanup first.

### `news_articles`

```sql
CREATE TABLE news_articles (
    id              VARCHAR(36) PRIMARY KEY,
    title           VARCHAR(512) NOT NULL,
    excerpt         TEXT NOT NULL,
    body            TEXT NOT NULL,
    author          VARCHAR(128) NOT NULL,
    category        VARCHAR(64) NOT NULL,
    published_date  DATE,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);
```

### `refresh_tokens`

```sql
CREATE TABLE refresh_tokens (
    id          VARCHAR(36) PRIMARY KEY,
    user_id     VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(64) NOT NULL UNIQUE,    -- SHA-256 hex of raw UUID token
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT now(),
    revoked_at  TIMESTAMPTZ,                    -- NULL = active; set on logout/rotation
    user_agent  VARCHAR(512),
    ip_address  VARCHAR(45)                     -- IPv4 or IPv6
);
```

### `audit_log`

```sql
CREATE TABLE audit_log (
    id          BIGSERIAL PRIMARY KEY,
    actor_id    VARCHAR(36),                    -- no FK — preserved after user deletion
    actor_name  VARCHAR(128),
    action      VARCHAR(64) NOT NULL,           -- e.g. "member.invite", "profile.admin_edit"
    target_type VARCHAR(32),                    -- e.g. "member", "user"
    target_id   VARCHAR(36),
    detail      JSONB,                          -- action-specific payload
    ip_address  VARCHAR(45),
    created_at  TIMESTAMPTZ DEFAULT now()
);
```

---

## Indexes

| Table | Index | Type | Purpose |
|---|---|---|---|
| `users` | `email` | UNIQUE B-tree | Login lookup |
| `users` | `research_group_id` | B-tree | Filter users by group |
| `members` | `user_id` | B-tree | Lookup user's memberships |
| `members` | `email` | B-tree | Invite lookup |
| `members` | `research_group_id` | B-tree | Group roster queries |
| `members` | `(user_id, research_group_id)` | UNIQUE B-tree | Duplicate prevention |
| `resources` | `uploaded_by_id` | B-tree | User's uploads |
| `resources` | `research_group_id` | B-tree | Group resources |
| `notices` | `posted_by_id` | B-tree | Author lookup |
| `refresh_tokens` | `user_id` | B-tree | Revoke all sessions for a user |
| `refresh_tokens` | `token_hash` | UNIQUE B-tree | Token validation |
| `audit_log` | `(actor_id, created_at)` | B-tree | Activity timeline per user |

---

## Migrations

Managed by **Alembic**. Migration files in `backend/alembic/versions/`.

### 0001 — Initial Schema (`2026-05-27`)

Creates all 5 core tables: `users`, `research_groups`, `members`, `notices`, `resources`, `news_articles`. Creates the `userrole` PostgreSQL enum. Adds email unique index and research_group_id index on users.

### 0002 — Security & Integrity (`2026-05-27`)

- Creates `refresh_tokens` table with FK → users (CASCADE)
- Creates `audit_log` table (no FK on `actor_id`)
- Adds FK: `members.user_id` → `users.id` (SET NULL)
- Adds FK: `members.research_group_id` → `research_groups.id` (CASCADE)
- Adds UNIQUE constraint: `(members.user_id, members.research_group_id)`
- Adds FK: `notices.posted_by_id` → `users.id` (SET NULL)
- Adds FK: `resources.uploaded_by_id` → `users.id` (RESTRICT)
- Adds index: `(audit_log.actor_id, created_at)`

### Running Migrations

```bash
# Upgrade to latest
docker compose exec backend alembic upgrade head

# Check current revision
docker compose exec backend alembic current

# Show migration history
docker compose exec backend alembic history

# Downgrade one step
docker compose exec backend alembic downgrade -1
```

---

## Alembic Configuration

`alembic.ini` points to `backend/alembic/env.py`. The env script uses `DATABASE_URL_SYNC` (psycopg2) for migration execution. At API startup, `main.py` reads the current Alembic revision via `MigrationContext` and logs a warning if the DB is behind — but does not block startup.
