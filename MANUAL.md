# Robita CIR — Operations Manual

> Personal reference for Kushagra. Last updated: 2026-05-29.

---

## Table of Contents

1. [Local Development](#1-local-development)
2. [Running Tests](#2-running-tests)
3. [Database Operations](#3-database-operations)
4. [User & Role Management](#4-user--role-management)
5. [File Storage (MinIO)](#5-file-storage-minio)
6. [Authentication Flow](#6-authentication-flow)
7. [API Quick Reference](#7-api-quick-reference)
8. [Production Deployment](#8-production-deployment)
9. [Troubleshooting](#9-troubleshooting)
10. [Credentials Reference](#10-credentials-reference)

---

## 1. Local Development

### First-time setup

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env — change POSTGRES_PASSWORD, SECRET_KEY, S3_SECRET_KEY at minimum
# SECRET_KEY: python -c "import secrets; print(secrets.token_hex(32))"

# 2. Start all 7 services (DB + MinIO + Redis + backend + worker + frontend + backup)
docker compose up --build

# 3. Run all 4 migrations
docker compose exec backend alembic upgrade head

# 4. Seed the database
docker compose exec backend python seed.py
```

The app is then at:
- Frontend: http://localhost
- API docs: http://localhost:8000/api/docs
- MinIO console: http://localhost:9001 (user: minioadmin / minioadmin by default)

Services summary:

| Service | Purpose |
|---|---|
| `db` | PostgreSQL 16 — port 5433 on host |
| `minio` | Object storage — port 9000 (API), 9001 (console) |
| `redis` | arq job queue broker (internal only) |
| `backend` | FastAPI — port 8000 |
| `worker` | arq background job worker (no public port) |
| `frontend` | React + nginx — port 80 |
| `backup` | Daily pg_dump cron, 30-day retention (no public port) |

> **WSL2 note**: The Docker containers cannot reach PyPI or npm due to WSL2/Docker Desktop VM DNS isolation.
> Python packages are installed from pre-downloaded wheels in `backend/wheels/` — no internet needed for the backend build.
> The frontend build copies `frontend/node_modules/` from the host directly into the image — no `npm ci` is run inside Docker.
> See [Regenerating Python wheels](#regenerating-python-wheels) and [Regenerating node_modules](#regenerating-node_modules) if you add packages.

> **Port note**: PostgreSQL is exposed on host port **5433** (not 5432) because the host machine already runs PostgreSQL on 5432.

### Day-to-day

```bash
docker compose up          # start (no rebuild)
docker compose up --build  # after Python/npm changes
docker compose down        # stop; data is preserved in volumes
docker compose down -v     # stop AND wipe all data (full reset)
```

### Backend-only hot reload (faster dev cycle)

```bash
# Stop the backend container, run locally against the dockerized DB + MinIO + Redis
docker compose up db minio redis -d

cd backend
pip install --no-index --find-links=./wheels -r requirements.txt
DATABASE_URL=postgresql+asyncpg://robita:robita_dev_pw@localhost:5433/robita_db \
S3_ENDPOINT=http://localhost:9000 \
SECRET_KEY=dev_secret_for_local \
RATE_LIMIT_ENABLED=false \
uvicorn app.main:app --reload --port 8000
```

### Smoke-testing the API (WSL2)

On WSL2, HTTP calls from the host go through the institutional proxy and get intercepted.
Test from inside the container instead:

```bash
docker compose exec backend python3 -c "
import httpx
r = httpx.post('http://localhost:8000/api/auth/login',
               data={'username': 'admin@robita.iiita.ac.in', 'password': 'admin@robita123'},
               headers={'Content-Type': 'application/x-www-form-urlencoded'})
token = r.json()['access_token']
me = httpx.get('http://localhost:8000/api/auth/me',
               headers={'Authorization': f'Bearer {token}'})
print(me.json())
"
```

### Regenerating Python wheels

If you add or upgrade a package in `requirements.txt`, regenerate the wheels on the host (which has internet access):

```bash
cd backend
rm -rf wheels/
pip download \
  --python-version 3.12 \
  --platform manylinux_2_17_x86_64 \
  --only-binary=:all: \
  -r requirements.txt \
  -d wheels/
docker compose up --build backend
```

### Regenerating node_modules

If you add or change a package in `frontend/package.json`, reinstall on the host first (which can reach npm):

```bash
cd frontend
npm install            # installs / updates node_modules on the host
docker compose up --build frontend
```

The updated `node_modules/` will be copied into the image on the next build.
No `.dockerignore` is set for the frontend directory, so Docker includes `node_modules` in the build context automatically.

---

## 2. Running Tests

```bash
# Create the test DB once (note: port 5433 on this machine)
psql -h localhost -p 5433 -U robita -c "CREATE DATABASE robita_test;"

cd backend
pip install --no-index --find-links=./wheels -r requirements-test.txt

# Run everything
pytest

# Run a specific file
pytest tests/test_auth.py

# Verbose output
pytest -v --tb=short

# Re-run only last failures
pytest --lf
```

Tests create their own tables in `robita_test`, seed them, run all tests, then drop everything. Fully isolated from dev data.

**Env vars respected by tests:**

| Var | Default in tests | Purpose |
|---|---|---|
| `DATABASE_URL_TEST` | `postgresql+asyncpg://robita:robita_dev_pw@localhost:5432/robita_test` | Test DB URL |
| `RATE_LIMIT_ENABLED` | `false` (forced by conftest) | Prevents rate-limit flakiness |
| `SECRET_KEY` | `test_secret_key_…` (forced by conftest) | Bypasses prod secret check |

> **Port mismatch**: The conftest default uses port 5432, but on this machine the DB container is on 5433.
> Set `DATABASE_URL_TEST` explicitly when running tests from the host:
> ```bash
> DATABASE_URL_TEST=postgresql+asyncpg://robita:robita_dev_pw@localhost:5433/robita_test pytest
> ```
> Running tests from inside the container (port 5432 internally) works without this override.

---

## 3. Database Operations

### Run migrations

```bash
# Apply all pending migrations
docker compose exec backend alembic upgrade head

# Check current revision
docker compose exec backend alembic current

# Show migration history
docker compose exec backend alembic history --verbose

# Rollback one step
docker compose exec backend alembic downgrade -1

# Rollback to a specific revision
docker compose exec backend alembic downgrade 0001
```

### Create a new migration

```bash
# After changing a SQLAlchemy model, auto-generate a migration:
docker compose exec backend alembic revision --autogenerate -m "describe the change"

# Always review the generated file in alembic/versions/ before applying!
```

### Connect directly to the database

```bash
# From host (port 5433 on this machine)
psql -h localhost -p 5433 -U robita -d robita_db

# From inside the container (port 5432 internally)
docker compose exec db psql -U robita -d robita_db
```

### Backup and restore

```bash
# Backup
docker compose exec db pg_dump -U robita robita_db > backup-$(date +%Y%m%d).sql

# Restore
cat backup-20260101.sql | docker compose exec -T db psql -U robita robita_db
```

### Reset everything

```bash
docker compose down -v          # wipe volumes
docker compose up --build -d    # fresh start
docker compose exec backend alembic upgrade head
docker compose exec backend python seed.py
```

### DB health endpoint

```
GET /health/db
```
Returns pool stats: `pool_size`, `checked_in`, `checked_out`, `overflow`.

---

## 4. User & Role Management

### Roles and what they can do

| Role | Can do |
|---|---|
| **Alumni** | Log in, edit own profile (bio, publications, skills) |
| **Student** | Above + read notices |
| **Faculty** | Above + upload resources, post news |
| **Research Group Lead** | Above + update own group, invite members, manage projects |
| **Management Committee** | Above + create/edit own notices, news articles |
| **Moderator** | Above + edit/delete *any* notice or news, manage all resources |
| **CIR Head** | Above + invite/remove members in *any* group, edit profiles, edit CMS page content |
| **Admin** | Everything + user creation/management |

> **Note**: "President" was renamed to "CIR Head" in migration 0003.

### Change a user's role (Admin panel or psql)

Via the portal: Log in as Admin → `/portal/admin` → find user → edit role.

Via psql:
```sql
UPDATE users
SET role = 'Research Group Lead'
WHERE email = 'someone@iiita.ac.in';
```

Valid role strings: `Student`, `Alumni`, `Faculty`, `Research Group Lead`, `Management Committee`, `Moderator`, `CIR Head`, `Admin`

### Create a user (Admin panel or psql)

Via portal: Admin Panel → "Create User".

Via psql (use for initial bootstrap only):
```sql
INSERT INTO users (id, name, email, hashed_password, role, is_active, auth_provider)
VALUES (gen_random_uuid()::text, 'New User', 'user@iiita.ac.in',
        '$2b$12$...bcrypt_hash...', 'Student', true, 'local');
```

### Deactivate a user

```sql
UPDATE users SET is_active = false WHERE email = 'someone@iiita.ac.in';
```

This immediately invalidates their JWT (login check requires `is_active = true`). Their refresh token will also fail on the next rotation attempt.

### Revoke all sessions for a user

```sql
UPDATE refresh_tokens
SET revoked_at = now()
WHERE user_id = (SELECT id FROM users WHERE email = 'someone@iiita.ac.in')
  AND revoked_at IS NULL;
```

### View active sessions

```sql
SELECT rt.user_id, u.email, rt.created_at, rt.expires_at, rt.ip_address, rt.user_agent
FROM refresh_tokens rt
JOIN users u ON u.id = rt.user_id
WHERE rt.revoked_at IS NULL AND rt.expires_at > now()
ORDER BY rt.created_at DESC;
```

### View audit log

```sql
-- Last 50 actions
SELECT created_at, actor_name, action, target_type, target_id, detail
FROM audit_log
ORDER BY created_at DESC
LIMIT 50;

-- All actions by a specific user
SELECT * FROM audit_log WHERE actor_id = 'u001';

-- All member invite/remove actions
SELECT * FROM audit_log WHERE action IN ('member.invite', 'member.remove');
```

### Add a new user

Preferred: Admin Panel (`/portal/admin`) → "Create User".

Or via the Admin API:
```bash
# Get an admin token first, then:
curl -X POST http://localhost:8000/api/admin/users \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"New User","email":"user@iiita.ac.in","password":"initialpass","role":"Student"}'
```

### Email / password reset

If a user forgets their password:
- If `SMTP_HOST` is configured: user clicks "Forgot password?" on the login screen.
- If SMTP is not configured: as admin, use Admin Panel → user → "Reset Password" to set a temporary password.

To test password reset emails in dev (SMTP unconfigured), the reset token is printed to the backend log:
```bash
docker compose logs backend | grep "would send"
```

### Background worker check

```bash
# Verify worker is connected to Redis and processing jobs
docker compose logs worker --tail=50

# Manually trigger token cleanup (dev only)
docker compose exec worker python -c "
import asyncio
from app.jobs import cleanup_expired_tokens_job
asyncio.run(cleanup_expired_tokens_job({}))
"
```

---

## 5. File Storage (MinIO)

### How it works

- **Dev**: MinIO runs as a Docker container. Backend uses `http://minio:9000` internally. Pre-signed URLs use `http://localhost:9000` so your browser can reach them.
- **Prod**: MinIO runs in Docker but is not exposed externally. Pre-signed URLs use your public domain.
- **Fallback**: If `S3_ENDPOINT` is empty in `.env`, files are stored on local disk at `UPLOAD_DIR` and served via `GET /api/files/<key>` (auth-gated).

### Access the MinIO console (dev)

http://localhost:9001

Credentials: `minioadmin` / `minioadmin` (or whatever you set in `.env`).

### Create the bucket manually (if not auto-created)

The S3Storage backend creates the bucket automatically on startup. If it fails:

```bash
docker compose exec minio mc alias set local http://localhost:9000 minioadmin minioadmin
docker compose exec minio mc mb local/robita
```

### File layout in the bucket

```
robita/
├── avatars/      ← user profile pictures  (key: avatars/<user_id>.jpg)
└── resources/    ← uploaded documents      (key: resources/<uuid>.pdf)
```

### Backup MinIO data

```bash
# Mirror all objects to a local directory
docker compose exec minio mc mirror local/robita /backup/robita-$(date +%Y%m%d)
```

---

## 6. Authentication Flow

### Login

```
POST /api/auth/login
Content-Type: application/x-www-form-urlencoded

username=email@example.com&password=pass
```

Returns:
```json
{ "access_token": "<jwt>", "token_type": "bearer" }
```
Also sets an `HttpOnly; Secure; SameSite=Strict` cookie `refresh_token` (valid for 30 days, scoped to `/api/auth` path only).

### Use the access token

Add to every protected request:
```
Authorization: Bearer <access_token>
```

Access tokens expire in **15 minutes**.

### Refresh

When you get a `401`, call:
```
POST /api/auth/refresh
(cookie refresh_token is sent automatically by the browser)
```

Returns a new `access_token` and rotates the cookie (old refresh token is immediately revoked).

### Logout

```
POST /api/auth/logout
```

Revokes the refresh token in the DB and clears the cookie. The access token expires naturally (max 15 min remaining).

### Rate limit on login

`POST /api/auth/login` is limited to **5 requests per minute per IP**. Returns `429 Too Many Requests` when exceeded.

---

## 7. API Quick Reference

Interactive docs: `/api/docs` (Swagger UI) — `/api/redoc` (ReDoc)

### Pagination

All list endpoints accept `?skip=0&limit=50` (max `limit=200`).

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | — | Login — rate limited 5/min |
| `POST` | `/api/auth/refresh` | cookie | Rotate refresh token |
| `POST` | `/api/auth/logout` | cookie | Revoke session |
| `GET` | `/api/auth/me` | Bearer | Current user info (with email) |
| `GET` | `/api/profile/{id}` | — | Public profile (no email) |
| `PATCH` | `/api/profile/me` | Bearer | Update own profile |
| `POST` | `/api/profile/me/avatar` | Bearer | Upload avatar (JPEG/PNG/WebP/GIF, max 5 MB) |
| `PATCH` | `/api/profile/{id}` | Admin | Admin edit any profile (audit-logged) |
| `GET` | `/api/research-groups` | — | List all groups |
| `GET` | `/api/research-groups/{id}` | — | Get single group |
| `GET` | `/api/members` | — | List members (filter: group, batch) |
| `GET` | `/api/members/me` | Bearer | Same as `/auth/me` |
| `POST` | `/api/members/invite` | RG Lead+ | Invite user to group |
| `DELETE` | `/api/members/{id}` | President/Admin | Remove member |
| `GET` | `/api/notices` | Bearer | List notices (pinned first) |
| `POST` | `/api/notices` | MC/Mod/Pres/Admin | Create notice |
| `PATCH` | `/api/notices/{id}` | MC (own) / Mod+ | Update notice |
| `DELETE` | `/api/notices/{id}` | Mod/Pres/Admin | Delete notice |
| `POST` | `/api/notices/{id}/read` | Bearer | Mark notice read (persisted in notice_reads) |
| `DELETE` | `/api/notices/{id}/read` | Bearer | Mark notice unread |
| `GET` | `/api/news` | — | List news articles |
| `GET` | `/api/news/{id}` | — | Get single article |
| `POST` | `/api/news` | MC+ | Create article |
| `PATCH` | `/api/news/{id}` | MC+ | Update (owner or elevated) |
| `DELETE` | `/api/news/{id}` | Mod+ | Delete |
| `GET` | `/api/resources` | Bearer | List (filter: type, semester, group, uploader, search) |
| `POST` | `/api/resources` | RG Lead+ | Upload (multipart) |
| `GET` | `/api/resources/{id}/download` | Bearer | Download / presigned redirect |
| `DELETE` | `/api/resources/{id}` | Owner / Mod+ | Delete |
| `GET` | `/api/publications?user_id=` | — | List user publications |
| `GET` | `/api/publications/import-doi?doi=` | Bearer | CrossRef DOI lookup (not saved) |
| `POST` | `/api/publications` | Bearer | Create publication |
| `GET` | `/api/achievements?user_id=` | — | List user achievements |
| `POST` | `/api/achievements` | Bearer | Create achievement |
| `GET` | `/api/projects?research_group_id=` | Bearer | List group projects |
| `POST` | `/api/projects` | PROJECT_MANAGE | Create project |
| `GET` | `/api/group-updates?research_group_id=` | Bearer | List monthly updates |
| `POST` | `/api/group-updates` | GROUP_UPDATE | Submit update |
| `GET` | `/api/events?upcoming_only=true` | Bearer | List upcoming events |
| `POST` | `/api/events` | MC+ | Create event |
| `GET` | `/api/page-content` | — | List CMS blocks (optional `?section=home`) |
| `PATCH` | `/api/page-content/{slug}` | CIR Head/Admin | Edit CMS block |
| `GET` | `/api/search?q=&types=` | Bearer | Full-text search across entities |
| `GET` | `/api/admin/users` | Admin | List all users |
| `POST` | `/api/admin/users` | Admin | Create user |
| `PATCH` | `/api/admin/users/{id}` | Admin | Update role/status |
| `POST` | `/api/auth/change-password` | Bearer (local only) | Change password |
| `POST` | `/api/auth/forgot-password` | Public | Request password reset email |
| `POST` | `/api/auth/reset-password` | Public | Apply reset token |
| `GET` | `/api/files/{path}` | Bearer | Serve file (local storage) |
| `GET` | `/health` | — | Liveness probe |
| `GET` | `/health/db` | — | DB connectivity + pool stats |

---

## 8. Production Deployment

### Prerequisites

1. A server (Ubuntu 22.04+) with Docker + Docker Compose v2 installed.
2. A domain pointed at the server's IP (DNS A-record).
3. Ports 80 and 443 open in the firewall.

### First deploy

```bash
# On the server
git clone <repo> /opt/robita && cd /opt/robita

# Configure environment
cp .env.example .env
nano .env
# Required: POSTGRES_PASSWORD, SECRET_KEY, S3_SECRET_KEY, DOMAIN, CERTBOT_EMAIL
# Also update: CORS_ORIGINS=https://<DOMAIN>
# Recommended: SMTP_HOST, SMTP_USER, SMTP_PASS (for password reset emails)

# Update nginx domain placeholder
sed -i "s/DOMAIN_PLACEHOLDER/$DOMAIN/g" nginx/nginx.prod.conf

# Build and start (HTTP first — needed for certificate issuance)
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d

# Issue TLS certificate (one-time)
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm certbot \
  certonly --webroot -w /var/www/certbot \
  -d $DOMAIN \
  --email $CERTBOT_EMAIL \
  --agree-tos --no-eff-email

# Restart nginx to pick up the cert
docker compose -f docker-compose.yml -f docker-compose.prod.yml restart nginx

# Run migrations and seed
docker compose exec backend alembic upgrade head
docker compose exec backend python seed.py
```

### Subsequent deploys

```bash
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
docker compose exec backend alembic upgrade head   # only if there are new migrations
```

### Production wheel build

On the production server (which has internet access), you don't need the wheels workaround. Edit `backend/Dockerfile` to remove the `--no-index --find-links` flags and use normal `pip install -r requirements.txt`.

### TLS auto-renewal

The `certbot` container renews certificates every 12 hours automatically.

---

## 9. Troubleshooting

### `SECRET_KEY is the insecure development default`

The app refuses to start if `SECRET_KEY` is the placeholder and `RATE_LIMIT_ENABLED=true`. Fix:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
# paste the output into .env as SECRET_KEY=...
docker compose up -d backend
```

### `DB migrations out of date` warning in logs

```bash
docker compose exec backend alembic upgrade head
```

### `429 Too Many Requests` on login

You've hit the 5/minute per-IP rate limit. Wait 1 minute. In tests, ensure `RATE_LIMIT_ENABLED=false` is set before the app is imported (conftest.py already does this).

### Docker build can't install packages (WSL2)

Docker containers on WSL2 can't reach PyPI. The build uses pre-downloaded wheels from `backend/wheels/`. If the build fails with `ERROR: Could not find a version that satisfies the requirement ...`:

1. Regenerate wheels from the host (which has internet):
   ```bash
   cd backend && rm -rf wheels/
   pip download --python-version 3.12 --platform manylinux_2_17_x86_64 \
     --only-binary=:all: -r requirements.txt -d wheels/
   ```
2. Rebuild: `docker compose up --build backend`

### API calls from host return `Gateway Timeout` (WSL2)

The institutional proxy intercepts outgoing HTTP. Test from inside the container instead:

```bash
docker compose exec backend python3 -c "
import httpx
r = httpx.get('http://localhost:8000/health')
print(r.json())
"
```

### MinIO health check failing

```bash
docker compose logs minio
# Common fix: recreate the volume
docker compose down
docker volume rm robitaiiita_minio_data   # check exact name with: docker volume ls
docker compose up -d minio
```

### Tests fail with `asyncpg.InvalidCatalogNameError`

The test database doesn't exist. Create it:

```bash
psql -h localhost -p 5433 -U robita -c "CREATE DATABASE robita_test;"
```

Then pass the port-corrected URL:

```bash
DATABASE_URL_TEST=postgresql+asyncpg://robita:robita_dev_pw@localhost:5433/robita_test pytest
```

### `DuplicateTable` or `DuplicateObject` during migration

Usually means migration state is inconsistent. Check the current head:

```bash
docker compose exec backend alembic current
docker compose exec db psql -U robita -d robita_db -c "SELECT * FROM alembic_version;"
```

If the DB is at an unexpected revision, you may need to manually delete the `alembic_version` row and re-run from scratch (dev only):

```bash
docker compose exec db psql -U robita -d robita_db -c "DELETE FROM alembic_version;"
docker compose exec backend alembic upgrade head
```

### `userrole invalid input value` on login

SQLAlchemy is storing enum `.name` (e.g. `research_group_lead`) but the PostgreSQL type expects `.value` (e.g. `Research Group Lead`). Check that `app/models/user.py` has:

```python
role: Mapped[UserRole] = mapped_column(
    Enum(UserRole, values_callable=lambda obj: [e.value for e in obj]),
    ...
)
```

### Frontend shows old data after profile update

The `avatar_path` field stores a storage key (`avatars/u001.jpg`), not a URL.
- **Local storage**: fetch `GET /api/files/avatars/u001.jpg` with `Authorization: Bearer <token>`
- **MinIO**: the backend generates a 1-hour presigned URL via `storage.url(key)` — the profile response already contains it

### Check if a refresh token is active

```sql
SELECT id, user_id, created_at, expires_at, revoked_at, ip_address
FROM refresh_tokens
ORDER BY created_at DESC
LIMIT 10;
```

### Worker not processing jobs

```bash
# Check worker is running and connected
docker compose logs worker --tail=30

# If worker shows "Cannot connect to Redis":
docker compose ps redis   # verify Redis is healthy
docker compose restart worker
```

### Password reset token not received

If `SMTP_HOST` is empty, the email is logged to stdout — not actually sent:
```bash
docker compose logs backend | grep -i "would send\|subject: Reset"
```
The log line includes the full reset URL with the raw token.

### Search returns no results

The search uses `websearch_to_tsquery('english', ...)` inline. If you're searching in non-English text or short abbreviations, try broader terms. Search covers: member names/bios, resource titles/descriptions, notice titles/bodies, news titles/excerpts.

### `409 Conflict` when submitting monthly update

Each group can only have one update per month (unique constraint on `(research_group_id, month)`). Check existing updates:
```sql
SELECT month, submitted_by_id, created_at FROM group_updates
WHERE research_group_id = '<gid>' ORDER BY month DESC LIMIT 5;
```

---

## 10. Credentials Reference

See `CREDENTIALS.local` (gitignored) for the deployed dev credentials.

### Default dev credentials (from seed.py)

| Role | Email | Password |
|---|---|---|
| Admin | admin@robita.iiita.ac.in | admin@robita123 |
| CIR Head | meera.bose@iiita.ac.in | password123 |
| Moderator | rohan.mishra@iiita.ac.in | password123 |
| RG Lead (HRI) | kushagra@iiita.ac.in | password123 |
| Faculty | gcnandi@iiita.ac.in | faculty123 |
| Alumni | arjun.s.alumni@iiita.ac.in | alumni123 |
| MC | aisha.khan@iiita.ac.in | password123 |
| Student | kavya.iyer@iiita.ac.in | password123 |

### Dev infrastructure

| Service | Host URL | Internal URL | Credentials |
|---|---|---|---|
| PostgreSQL | localhost:**5433** | db:5432 | robita / robita_dev_pw |
| MinIO API | http://localhost:9000 | http://minio:9000 | minioadmin / minioadmin |
| MinIO Console | http://localhost:9001 | — | minioadmin / minioadmin |
| Redis | — | redis:6379 | no auth (dev) |
| Backend API | http://localhost:8000 | http://backend:8000 | — |
| API Docs | http://localhost:8000/api/docs | — | — |
| Frontend | http://localhost | — | — |

> **All prod credentials must be changed before deployment.**
> Generate a secure secret key:
> ```bash
> python -c "import secrets; print(secrets.token_hex(32))"
> ```
