# Deployment

## Prerequisites

- Docker Engine 24+ and Docker Compose v2
- Git
- (Production) Domain name with DNS, ports 80 and 443 open

---

## Development

### First-time setup

```bash
# 1. Configure
cp .env.example .env
# Edit .env — minimum required:
#   POSTGRES_PASSWORD=<choose-a-password>
#   SECRET_KEY=<random-hex-32>   (python -c "import secrets; print(secrets.token_hex(32))")
#   S3_SECRET_KEY=<minio-password>
# Optional but recommended:
#   SMTP_HOST, SMTP_USER, SMTP_PASS  (for password reset emails)

# 2. Build and start all 7 services
docker compose up --build

# 3. Apply all 4 DB migrations
docker compose exec backend alembic upgrade head

# 4. Seed demo data
docker compose exec backend python seed.py
```

### Service ports (development)

| Service | Port | Purpose |
|---|---|---|
| frontend | 80 | React SPA served by nginx (proxies /api/* to backend) |
| backend | 8000 | FastAPI direct access + Swagger UI |
| db | 5433 | PostgreSQL (host port; 5432 may be occupied) |
| minio | 9000 | S3 API |
| minio | 9001 | MinIO web console (minioadmin / minioadmin) |
| redis | — | Internal only (arq broker) |
| worker | — | arq job worker (no external port) |
| backup | — | Daily pg_dump cron (no external port) |

> **WSL2 note:** HTTP requests from the WSL2 host go through the institutional proxy. Test the API from inside the container:
> ```bash
> docker compose exec backend python3 -c "import httpx; print(httpx.get('http://localhost:8000/health').json())"
> ```

### Rebuilding after code changes

```bash
# Backend code change
docker compose up --build backend worker

# Frontend code change (also rebuilds node_modules if added packages)
docker compose up --build frontend

# Full rebuild
docker compose up --build
```

---

## Docker Build Details

### Backend (`backend/Dockerfile`)

Multi-stage:
1. **wheels stage** — copies `wheels/` directory (pre-downloaded Python wheels)
2. **final** — `pip install --no-index --find-links=./wheels` (no internet needed inside Docker)

The `wheels/` directory is the WSL2/Docker Desktop DNS workaround — Docker containers can't reach PyPI on the institutional network.

To regenerate wheels after adding packages to `requirements.txt`:
```bash
cd backend
pip download \
  --python-version 3.12 \
  --platform manylinux_2_17_x86_64 \
  --only-binary=:all: \
  -r requirements.txt \
  -d wheels/
docker compose up --build backend worker
```

### Frontend (`frontend/Dockerfile`)

Two-stage:
1. **builder** — `node:22-slim` (Debian/glibc). Copies pre-installed `node_modules` from host build context. Does NOT run `npm ci` inside Docker (avoids npm registry access + glibc vs musl native binding issue with Alpine).
2. **server** — `nginx:stable-alpine`. Serves compiled `dist/`.

After adding or changing npm packages:
```bash
cd frontend
npm install          # installs/updates node_modules on the host
docker compose up --build frontend
```

`VITE_API_URL` is injected as a build arg (`/api` in compose — nginx proxies all `/api/*` to the backend container).

---

## arq Background Worker

The `worker` service runs `python -m arq app.worker.WorkerSettings`. It connects to Redis and executes:

**Queued jobs** (enqueued by the API on demand):
- `send_email_job` — sends a transactional email via SMTP

**Nightly cron jobs:**
- `cleanup_expired_tokens_job` — deletes expired refresh tokens and used/expired password reset tokens
- `reconcile_member_counts_job` — resyncs `research_groups.member_count` with actual row counts

To check worker status:
```bash
docker compose logs -f worker
```

---

## Email Setup

Leave `SMTP_HOST` empty for local dev — emails are logged to stdout instead of being sent. To enable real sending:

```env
SMTP_HOST=smtp.gmail.com       # or your institutional SMTP relay
SMTP_PORT=587
SMTP_USER=youraddress@gmail.com
SMTP_PASS=app_password_here
SMTP_FROM=noreply@robita.iiita.ac.in
SMTP_TLS=true
```

The reset link format is `{FRONTEND_BASE_URL}/reset-password?token=<raw>`. Set `FRONTEND_BASE_URL` in `.env` to your public domain for production (e.g. `https://robita.iiita.ac.in`).

---

## Production

The production stack layers `docker-compose.prod.yml` on top of the base file:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

Additional required env vars:
```env
DOMAIN=robita.iiita.ac.in
CERTBOT_EMAIL=admin@iiita.ac.in
FRONTEND_BASE_URL=https://robita.iiita.ac.in   # used in password-reset emails
COOKIE_SECURE=true                             # required for HTTPS cookie security
```

| Service | Change from dev |
|---|---|
| backend | Multiple uvicorn workers (`--workers 4`) |
| nginx | TLS termination, HSTS, security headers, gzip |
| certbot | Obtains and renews Let's Encrypt certificates |
| minio | Internal-only (no host port binding) |
| db | No host port binding |

---

## Database Operations

```bash
# Connect directly
psql -h localhost -p 5433 -U robita -d robita_db

# Manual backup
docker compose exec db pg_dump -U robita robita_db | gzip > backup_$(date +%Y%m%d).sql.gz

# Restore from backup
zcat backup_YYYYMMDD.sql.gz | docker compose exec -T db psql -U robita -d robita_db

# Automated backups
# The 'backup' container runs daily pg_dump to /backups volume, retains 30 days.
docker compose exec backup ls /backups

# Full reset (dev only — destroys all data)
docker compose exec backend alembic downgrade base
docker compose exec backend alembic upgrade head
docker compose exec backend python seed.py
```

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `POSTGRES_DB` | Yes | — | Database name |
| `POSTGRES_USER` | Yes | — | DB user |
| `POSTGRES_PASSWORD` | Yes | — | DB password |
| `DATABASE_URL` | Yes | — | `postgresql+asyncpg://user:pass@db:5432/dbname` |
| `DATABASE_URL_SYNC` | Yes | — | `postgresql+psycopg2://...` (Alembic) |
| `SECRET_KEY` | Yes | dev default | JWT signing key — **must change in production** |
| `ALGORITHM` | No | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | `15` | |
| `REFRESH_TOKEN_EXPIRE_DAYS` | No | `30` | |
| `CORS_ORIGINS` | No | `http://localhost,...` | Comma-separated allowed origins |
| `MAX_UPLOAD_MB` | No | `50` | |
| `S3_ENDPOINT` | No | `http://minio:9000` | Empty = local disk storage |
| `S3_ACCESS_KEY` | No | `minioadmin` | |
| `S3_SECRET_KEY` | No | `minioadmin` | **Change in production** |
| `S3_BUCKET` | No | `robita` | |
| `S3_PUBLIC_ENDPOINT` | No | `http://localhost:9000` | Public URL for presigned links |
| `RATE_LIMIT_ENABLED` | No | `true` | Set `false` for tests |
| `SMTP_HOST` | No | `""` | Empty = log emails to stdout |
| `SMTP_PORT` | No | `587` | |
| `SMTP_USER` | No | `""` | |
| `SMTP_PASS` | No | `""` | |
| `SMTP_FROM` | No | `noreply@robita.iiita.ac.in` | |
| `SMTP_TLS` | No | `true` | STARTTLS on port 587 |
| `ERP_API_URL` | No | `""` | IIITA ERP API (future — leave empty) |
| `ERP_API_KEY` | No | `""` | |
| `REDIS_URL` | No | `redis://redis:6379/0` | arq broker |
| `FRONTEND_BASE_URL` | No | `http://localhost` | Base URL used in password-reset email links. Set to your public domain in production. |
| `COOKIE_SECURE` | No | `false` | Set `true` in production (HTTPS) so the refresh-token cookie is only sent over TLS. |
| `DOMAIN` | Prod only | — | Domain for nginx TLS |
| `CERTBOT_EMAIL` | Prod only | — | Let's Encrypt registration |

---

## Logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
docker compose logs -f worker
docker compose logs -f backup

# Last 100 lines
docker compose logs --tail=100 backend
```

---

## Stopping and Cleanup

```bash
# Stop all services, keep volumes
docker compose down

# Stop and wipe all data (DB + uploads + MinIO + Redis + backups)
docker compose down -v
```
