# Robita CIR — Operations Manual

> Personal reference for Kushagra. Last updated: 2026-05-27.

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

# 2. Start all services (DB + MinIO + backend + frontend)
docker compose up --build

# 3. Run migrations
docker compose exec backend alembic upgrade head

# 4. Seed the database
docker compose exec backend python seed.py
```

The app is then at:
- Frontend: http://localhost
- API docs: http://localhost:8000/api/docs
- MinIO console: http://localhost:9001 (user: minioadmin / minioadmin by default)

### Day-to-day

```bash
docker compose up          # start (no rebuild)
docker compose up --build  # after Python/npm changes
docker compose down        # stop; data is preserved in volumes
docker compose down -v     # stop AND wipe all data (full reset)
```

### Backend-only hot reload (faster dev cycle)

```bash
# Stop the backend container, run locally against the dockerized DB
docker compose up db minio -d
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

---

## 2. Running Tests

```bash
# Create the test DB once
psql -U robita -h localhost -c "CREATE DATABASE robita_test;"

cd backend
pip install -r requirements-test.txt

# Run everything
pytest

# Run a specific file
pytest tests/test_auth.py

# Run with output
pytest -v --tb=short

# Run only failing tests
pytest --lf
```

The test suite creates its own tables in `robita_test`, seeds them, runs all tests, then drops everything. Tests are fully isolated from your dev data.

**Env vars respected by tests:**
| Var | Default in tests | Purpose |
|---|---|---|
| `DATABASE_URL_TEST` | `postgresql+asyncpg://robita:robita_dev_pw@localhost:5432/robita_test` | Test DB |
| `RATE_LIMIT_ENABLED` | `false` (forced by conftest) | Prevents rate-limit flakiness |
| `SECRET_KEY` | `test_secret_key_…` (forced by conftest) | Bypasses prod secret check |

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
# From host (port 5432 is exposed in dev)
psql -U robita -h localhost -d robita_db

# From inside the container
docker compose exec db psql -U robita -d robita_db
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
| **Student** | View notices |
| **Research Group Lead** | Everything above + upload/delete own resources, update own group info, invite members to own group |
| **Management Committee** | Everything above + create/edit own notices, create/edit own news articles |
| **Moderator** | Everything above + edit/delete any notice or news, manage resources for all groups |
| **President** | Everything above + invite/remove members in any group |
| **Admin** | Everything — including editing any user's profile (`PROFILE_EDIT_ANY`) |

### Change a user's role (via psql)

```sql
UPDATE users
SET role = 'Research Group Lead'
WHERE email = 'someone@iiita.ac.in';
```

Valid role strings: `Student`, `Research Group Lead`, `Management Committee`, `President`, `Moderator`, `Admin`

### Deactivate a user

```sql
UPDATE users SET is_active = false WHERE email = 'someone@iiita.ac.in';
```

This immediately invalidates their JWT (the login check requires `is_active = true`). Their refresh token will also fail on the next rotation attempt.

### Create a new user (via seed script pattern)

Add an entry to `seed.py`'s user list and re-run `python seed.py`. The script is idempotent for groups/research-groups but may insert duplicate users — check the email column first:

```sql
SELECT id, email, role FROM users ORDER BY role;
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

### Revoke all sessions for a user

```sql
UPDATE refresh_tokens
SET revoked_at = now()
WHERE user_id = '<user_id>' AND revoked_at IS NULL;
```

### View active sessions

```sql
SELECT rt.user_id, u.email, rt.created_at, rt.expires_at, rt.ip_address, rt.user_agent
FROM refresh_tokens rt
JOIN users u ON u.id = rt.user_id
WHERE rt.revoked_at IS NULL AND rt.expires_at > now()
ORDER BY rt.created_at DESC;
```

---

## 5. File Storage (MinIO)

### How it works

- **Dev**: MinIO runs as a Docker container. Backend uses `http://minio:9000` internally. Pre-signed URLs use `http://localhost:9000` so your browser can reach them.
- **Prod**: MinIO still runs in Docker but is not exposed. Pre-signed URLs use your public domain (`https://robita.iiita.ac.in`).
- **Fallback**: If `S3_ENDPOINT` is empty in the env, files are stored on local disk at `UPLOAD_DIR` and served via `GET /api/files/<key>` (auth-gated).

### Access the MinIO console (dev)

http://localhost:9001

Default credentials: `minioadmin` / `minioadmin` (configured in `.env`).

### Create the bucket manually (if not auto-created)

```bash
# Via MinIO client inside the container
docker compose exec minio mc alias set local http://localhost:9000 minioadmin minioadmin
docker compose exec minio mc mb local/robita
```

### File layout inside the bucket

```
robita/
├── avatars/          ← user profile pictures  (key: avatars/<user_id>.jpg)
└── resources/        ← uploaded documents      (key: resources/<uuid>.pdf)
```

### Backup MinIO data

```bash
# Copy all objects to a local directory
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
Also sets an `HttpOnly` cookie `refresh_token` (valid for 30 days).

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
(cookie refresh_token is sent automatically)
```

Returns a new `access_token` and rotates the cookie.

### Logout

```
POST /api/auth/logout
```

Revokes the refresh token in the DB and clears the cookie. The access token expires naturally (max 15 min).

### Rate limit on login

`POST /api/auth/login` is limited to **5 requests per minute per IP**. Exceeding this returns `429 Too Many Requests`.

---

## 7. API Quick Reference

All endpoints are documented interactively at `/api/docs` (Swagger UI) and `/api/redoc`.

### Pagination

All list endpoints accept `?skip=0&limit=50` (max `limit=200`).

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | — | Login (rate limited: 5/min) |
| `POST` | `/api/auth/refresh` | cookie | Rotate refresh token |
| `POST` | `/api/auth/logout` | cookie | Revoke session |
| `GET` | `/api/auth/me` | Bearer | Current user info |
| `GET` | `/api/profile/{id}` | — | Public profile |
| `PATCH` | `/api/profile/me` | Bearer | Update own profile |
| `POST` | `/api/profile/me/avatar` | Bearer | Upload avatar |
| `PATCH` | `/api/profile/{id}` | Admin | Admin edit profile |
| `GET` | `/api/members` | — | List members (filterable) |
| `POST` | `/api/members/invite` | RG Lead+ | Invite user to group |
| `DELETE` | `/api/members/{id}` | President/Admin | Remove member |
| `GET` | `/api/notices` | Bearer | List notices |
| `POST` | `/api/notices` | MC/Mod/Pres/Admin | Create notice |
| `PATCH` | `/api/notices/{id}` | MC (own) / Mod+ | Update notice |
| `DELETE` | `/api/notices/{id}` | Mod/Pres/Admin | Delete notice |
| `GET` | `/api/news` | — | List news articles |
| `POST` | `/api/news` | MC/Mod/Pres/Admin | Create article |
| `PATCH` | `/api/news/{id}` | MC/Mod/Pres/Admin | Update article |
| `DELETE` | `/api/news/{id}` | Mod/Pres/Admin | Delete article |
| `GET` | `/api/resources` | Bearer | List resources |
| `POST` | `/api/resources` | RG Lead+ | Upload resource |
| `GET` | `/api/resources/{id}/download` | Bearer | Download resource |
| `DELETE` | `/api/resources/{id}` | Owner / Mod+ | Delete resource |
| `GET` | `/api/research-groups` | — | List groups |
| `GET` | `/api/files/{path}` | Bearer | Serve file (local storage only) |
| `GET` | `/health` | — | Liveness probe |
| `GET` | `/health/db` | — | DB pool stats |

---

## 8. Production Deployment

### Prerequisites

1. A server (Ubuntu 22.04 recommended) with Docker + Docker Compose installed.
2. A domain pointed at the server's public IP (DNS A-record).
3. Ports 80 and 443 open in the firewall.

### First deploy

```bash
# On the server
git clone <repo> /opt/robita && cd /opt/robita

# Configure environment
cp .env.example .env
nano .env   # fill in POSTGRES_PASSWORD, SECRET_KEY, S3_SECRET_KEY, DOMAIN, CERTBOT_EMAIL

# Build and start (HTTP only first — needed for certificate issuance)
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

After this, the app is live at `https://<DOMAIN>`.

### Update nginx domain placeholder

The nginx config uses the literal string `DOMAIN_PLACEHOLDER`. Replace it with your domain:

```bash
sed -i "s/DOMAIN_PLACEHOLDER/$DOMAIN/g" nginx/nginx.prod.conf
```

### Subsequent deploys

```bash
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
docker compose exec backend alembic upgrade head   # if there are new migrations
```

### TLS auto-renewal

The `certbot` container renews certificates every 12 hours automatically. No manual action needed.

### Backups

```bash
# PostgreSQL dump
docker compose exec db pg_dump -U robita robita_db > backup-$(date +%Y%m%d).sql

# Restore
cat backup-20260101.sql | docker compose exec -T db psql -U robita robita_db
```

---

## 9. Troubleshooting

### `SECRET_KEY is the insecure development default`

The app refuses to start if `SECRET_KEY` is the placeholder value and `RATE_LIMIT_ENABLED=true`. Fix: set a real `SECRET_KEY` in `.env`.

### `DB migrations out of date` warning in logs

Run `docker compose exec backend alembic upgrade head`.

### `429 Too Many Requests` on login

You've hit the 5/minute per-IP rate limit. Wait 1 minute. If this happens in tests, make sure `RATE_LIMIT_ENABLED=false` is set before the app is imported.

### MinIO health check failing

```bash
docker compose logs minio
# Common cause: permissions on minio_data volume
docker compose down
docker volume rm robita_minio_data  # if you're OK losing dev files
docker compose up -d
```

### Frontend shows old data after profile update

The `avatar_path` field stores the storage key (e.g., `avatars/u001.jpg`), not a URL. The frontend must convert it via:
- **Local storage**: `GET /api/files/avatars/u001.jpg` (with auth header)
- **MinIO**: The backend's `storage.url(key)` generates a pre-signed URL — the profile response already has the correct URL.

### Tests fail with `asyncpg.InvalidCatalogNameError`

The test database doesn't exist. Run:
```bash
psql -U robita -h localhost -c "CREATE DATABASE robita_test;"
```

### Check if a refresh token is valid

```sql
SELECT * FROM refresh_tokens
WHERE token_hash = encode(sha256('<raw_token>'::bytea), 'hex');
```

---

## 10. Credentials Reference

See `CREDENTIALS.local` (gitignored) for all dev/test credentials.

### Default dev credentials (from seed.py)

| Role | Email | Password |
|---|---|---|
| Admin | admin@robita.iiita.ac.in | admin@robita123 |
| President | meera.bose@iiita.ac.in | president@robita123 |
| Moderator | rohan.mishra@iiita.ac.in | mod@robita123 |
| RG Lead (HRI) | arjun.sharma@iiita.ac.in | rglead@robita123 |
| MC | aisha.khan@iiita.ac.in | mc@robita123 |
| Student | kavya.iyer@iiita.ac.in | student@robita123 |

### Dev infrastructure

| Service | URL | Credentials |
|---|---|---|
| PostgreSQL | localhost:5432 | robita / robita_dev_pw |
| MinIO API | http://localhost:9000 | minioadmin / minioadmin |
| MinIO Console | http://localhost:9001 | minioadmin / minioadmin |
| API Docs | http://localhost:8000/api/docs | — |

> All prod credentials must be changed before deployment. Generate a secure secret key with:
> ```bash
> python -c "import secrets; print(secrets.token_hex(32))"
> ```
