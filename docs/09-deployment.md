# Deployment

## Prerequisites

- Docker Engine 24+ and Docker Compose v2
- Git
- (Production) A domain name with DNS pointing to the server
- (Production) Ports 80 and 443 open

---

## Development

### First-time setup

```bash
# 1. Configure environment
cp .env.example .env
# Edit .env — minimum required:
#   POSTGRES_PASSWORD=<choose-a-password>
#   SECRET_KEY=<random-hex-32>      (python -c "import secrets; print(secrets.token_hex(32))")
#   S3_SECRET_KEY=<minio-password>

# 2. Build and start (includes DB, MinIO, backend, frontend)
docker compose up --build

# 3. Apply DB migrations
docker compose exec backend alembic upgrade head

# 4. Seed demo data
docker compose exec backend python -m app.scripts.seed
```

### Service ports (development)

| Service | Port | Purpose |
|---|---|---|
| frontend | 80 | React app + nginx proxy |
| backend | 8000 | FastAPI (direct access) |
| db | 5433 | PostgreSQL (host port; 5432 may be taken) |
| minio | 9000 | S3 API |
| minio | 9001 | MinIO web console |

### Rebuilding after code changes

```bash
# Backend code change
docker compose up --build backend

# Frontend code change
docker compose up --build frontend

# Full rebuild
docker compose up --build
```

---

## Docker Build Details

### Backend (`backend/Dockerfile`)

Multi-stage build:
1. **wheels stage** — copies pre-downloaded `wheels/` directory
2. **final stage** — `pip install --no-index --find-links=./wheels` (no internet needed)

The `wheels/` directory contains 52 pre-downloaded Python wheels for Python 3.12 linux/x86_64. This is the WSL2/Docker Desktop DNS workaround — Docker containers on WSL2 can't reach PyPI.

To regenerate wheels (e.g., after updating `requirements.txt`):
```bash
cd backend
rm -rf wheels/
pip download \
  --python-version 3.12 \
  --platform manylinux_2_17_x86_64 \
  --only-binary=:all: \
  -r requirements.txt \
  -d wheels/
```

The `network: host` flag in `docker-compose.yml` build config is left in place — it was part of the WSL2 workaround investigation but is harmless with offline wheels.

### Frontend (`frontend/Dockerfile`)

Standard Node + Vite build. Accepts `VITE_API_URL` build arg (set to `/api` in compose so all requests go to the same nginx origin).

---

## Production

The production stack uses `docker-compose.prod.yml` layered on top of the base `docker-compose.yml`:

```bash
# Start production stack
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d

# Additional env vars required
DOMAIN=robita.iiita.ac.in
CERTBOT_EMAIL=admin@iiita.ac.in
```

### Production services

| Service | Change from dev |
|---|---|
| backend | Multiple uvicorn workers (`--workers 4`) |
| nginx | TLS termination, HSTS, security headers, rate limiting |
| certbot | Obtains and renews Let's Encrypt certificates |
| minio | Internal-only (no host port binding) |
| db | No host port binding |

### nginx (`nginx/nginx.prod.conf`)

- HTTP → HTTPS redirect
- HTTPS with TLS 1.2/1.3, strong cipher list
- HSTS with 1-year max-age
- Security headers: X-Frame-Options, X-Content-Type-Options, X-XSS-Protection, Referrer-Policy
- `/api/*` → upstream backend
- `/minio-console/*` → upstream MinIO console
- `/*` → React SPA (`dist/index.html` fallback for client-side routing)
- Gzip compression for text assets

### TLS certificate renewal

Certbot runs as a separate container and auto-renews certificates. The nginx container reloads on renewal via a shared volume.

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `POSTGRES_DB` | Yes | — | Database name (e.g. `robita_db`) |
| `POSTGRES_USER` | Yes | — | DB user (e.g. `robita`) |
| `POSTGRES_PASSWORD` | Yes | — | DB password |
| `DATABASE_URL` | Yes | — | `postgresql+asyncpg://user:pass@db:5432/dbname` |
| `DATABASE_URL_SYNC` | Yes | — | `postgresql+psycopg2://user:pass@db:5432/dbname` (Alembic) |
| `SECRET_KEY` | Yes | dev default | JWT signing key — must be changed in production |
| `ALGORITHM` | No | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | `15` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | No | `30` | Refresh token lifetime |
| `CORS_ORIGINS` | No | `http://localhost:5173,http://localhost` | Comma-separated allowed origins |
| `UPLOAD_DIR` | No | `/data/uploads` | Local file upload path (inside container) |
| `MAX_UPLOAD_MB` | No | `50` | Max file upload size |
| `S3_ENDPOINT` | No | `http://minio:9000` | MinIO/S3 endpoint (empty = use local disk) |
| `S3_ACCESS_KEY` | No | `minioadmin` | MinIO root user |
| `S3_SECRET_KEY` | No | `minioadmin` | MinIO root password — change in production |
| `S3_BUCKET` | No | `robita` | Bucket name |
| `S3_PUBLIC_ENDPOINT` | No | `http://localhost:9000` | Public URL for presigned links |
| `RATE_LIMIT_ENABLED` | No | `true` | Set `false` for tests / local dev |
| `DOMAIN` | Prod only | — | Domain name (nginx TLS config) |
| `CERTBOT_EMAIL` | Prod only | — | Let's Encrypt registration email |

---

## Database Operations

```bash
# Connect to DB
psql -h localhost -p 5433 -U robita -d robita_db

# Backup
docker compose exec db pg_dump -U robita robita_db > backup_$(date +%Y%m%d).sql

# Restore
cat backup.sql | docker compose exec -T db psql -U robita -d robita_db

# Reset (DESTRUCTIVE — dev only)
docker compose exec backend alembic downgrade base
docker compose exec backend alembic upgrade head
docker compose exec backend python -m app.scripts.seed
```

---

## Logs

```bash
# All services
docker compose logs -f

# Backend only
docker compose logs -f backend

# Last 100 lines
docker compose logs --tail=100 backend
```

---

## Stopping and Cleanup

```bash
# Stop (keep volumes)
docker compose down

# Stop and remove DB + storage volumes (DESTRUCTIVE)
docker compose down -v
```
