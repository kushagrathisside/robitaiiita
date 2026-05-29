# Robita CIR Portal

**Official web portal of the Centre for Intelligent Robotics, IIIT-Allahabad.**

A full-stack application combining a public-facing research website with a private member portal for students, faculty, alumni, research group leads, and administrators.

---

## Features

**Public website**
- Research groups showcase with live member counts and keyword tags
- Member profiles with publications, achievements, skills, and social links
- News and announcements
- Group-level publication listing aggregated from member profiles

**Member portal** (login required)
- Notice board with server-side read tracking and pinning
- Resource hub — upload, search, and download academic materials (PDFs, slides, reports)
- Research group workspace — members, projects, monthly updates
- People directory with full-text search
- DOI-based publication import (CrossRef API)
- Calendar of upcoming events and deadlines

**Admin / CIR Head**
- User management — create accounts, assign roles, reset passwords
- CMS editor for public page content blocks (hero text, about sections, etc.)
- Full audit trail of all write actions

**Auth**
- JWT access tokens (15 min) + rotating refresh tokens (30 day, HttpOnly cookie)
- bcrypt password hashing with optional forgot-password email flow
- `auth_provider` field designed for future IIITA ERP integration — disables Robita password management for externally-authenticated accounts

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router v7, Tailwind CSS, Axios |
| Backend | FastAPI, Python 3.12, Uvicorn |
| ORM | SQLAlchemy 2.0 (async) + asyncpg |
| Database | PostgreSQL 16 |
| Migrations | Alembic |
| File storage | MinIO (S3-compatible) / local disk fallback |
| Job queue | arq (async, Redis-backed) |
| Email | aiosmtplib (SMTP, graceful fallback) |
| Containers | Docker + Docker Compose (7 services) |
| CI | GitHub Actions |

---

## Quick Start

### Prerequisites
- Docker Engine 24+ and Docker Compose v2
- Git

### First-time setup

```bash
git clone <repo-url> && cd robitaiiita

# Configure environment
cp .env.example .env
# Edit .env — set at minimum:
#   POSTGRES_PASSWORD, SECRET_KEY, S3_SECRET_KEY

# Build and start all services
docker compose up --build

# Apply migrations
docker compose exec backend alembic upgrade head

# Load demo data
docker compose exec backend python seed.py
```

| Service | URL |
|---|---|
| Portal | http://localhost |
| API docs | http://localhost:8000/api/docs |
| MinIO console | http://localhost:9001 |

> **WSL2 / institutional network:** HTTP calls from the host may be intercepted by a proxy. Test the API from inside the container:
> ```bash
> docker compose exec backend python3 -c "import httpx; print(httpx.get('http://localhost:8000/health').json())"
> ```

### Demo accounts (seed data)

| Role | Email | Password |
|---|---|---|
| Admin | admin@robita.iiita.ac.in | admin@robita123 |
| CIR Head | meera.bose@iiita.ac.in | password123 |
| RG Lead | kushagra@iiita.ac.in | password123 |
| Faculty | gcnandi@iiita.ac.in | faculty123 |
| Student | kavya.iyer@iiita.ac.in | password123 |

---

## Services

```
frontend  :80    React SPA + nginx (proxies /api/* to backend)
backend   :8000  FastAPI
db        :5433  PostgreSQL 16
minio     :9000  S3 API   :9001 Web console
redis     —      arq job queue broker (internal)
worker    —      arq background jobs (email, nightly cleanup)
backup    —      Daily pg_dump, 30-day retention
```

---

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── models/      # SQLAlchemy ORM (19 tables)
│   │   ├── routers/     # FastAPI route handlers (16 domains)
│   │   ├── schemas/     # Pydantic request/response types
│   │   ├── email.py     # Async SMTP helper
│   │   ├── jobs.py      # arq background jobs
│   │   ├── worker.py    # arq worker settings + cron schedule
│   │   └── rbac.py      # 8 roles, 17 permissions
│   ├── alembic/versions/  # 4 migrations (0001 – 0004)
│   └── wheels/          # Pre-downloaded Python wheels (offline build)
│
├── frontend/
│   ├── src/
│   │   ├── pages/public/   # 15 public pages
│   │   ├── pages/portal/   # 10 authenticated pages
│   │   ├── components/     # UI primitives + layout
│   │   └── lib/api.js      # Axios client + all API modules
│   └── node_modules/    # Pre-installed (offline build)
│
├── .github/workflows/ci.yml  # pytest + ESLint + Vite build
├── docs/                     # Architecture, API, DB, security docs
├── MANUAL.md                 # Operator reference
├── upgradations.md           # Upgrade tracker and roadmap
└── docker-compose.yml
```

---

## Development

### Backend hot-reload (faster iteration)

```bash
# Start DB, MinIO, and Redis; run backend locally
docker compose up db minio redis -d

cd backend
pip install --no-index --find-links=./wheels -r requirements.txt

DATABASE_URL=postgresql+asyncpg://robita:robita_dev_pw@localhost:5433/robita_db \
S3_ENDPOINT=http://localhost:9000 \
REDIS_URL=redis://localhost:6379/0 \
SECRET_KEY=dev_secret \
RATE_LIMIT_ENABLED=false \
uvicorn app.main:app --reload --port 8000
```

### Adding Python packages

```bash
cd backend
pip download \
  --python-version 3.12 \
  --platform manylinux_2_17_x86_64 \
  --only-binary=:all: \
  -r requirements.txt -d wheels/
docker compose up --build backend worker
```

### Adding npm packages

```bash
cd frontend
npm install <package>
docker compose up --build frontend
```

The frontend build copies `node_modules/` from the host context — no npm registry access needed inside Docker.

### Migrations

```bash
# Apply
docker compose exec backend alembic upgrade head

# Create after model change
docker compose exec backend alembic revision --autogenerate -m "describe change"

# Check status
docker compose exec backend alembic current
```

---

## Roles

| Role | Key capabilities |
|---|---|
| Student | Read notices, browse resources |
| Alumni | Edit own profile |
| Faculty | Upload resources, post news |
| Research Group Lead | Manage own group (members, projects, updates) |
| Management Committee | Create notices and news |
| Moderator | Edit/delete any content |
| CIR Head | Full content management + CMS + profile admin |
| Admin | Everything + user management |

---

## Documentation

Detailed docs are in [`docs/`](docs/):

| File | Contents |
|---|---|
| [01-overview.md](docs/01-overview.md) | Repo layout, tech stack, quick start |
| [02-architecture.md](docs/02-architecture.md) | Service topology, request flows, design decisions |
| [03-backend.md](docs/03-backend.md) | Module reference, models, routers |
| [04-frontend.md](docs/04-frontend.md) | Routing, pages, API client |
| [05-database.md](docs/05-database.md) | Full schema (19 tables), migration history |
| [06-security.md](docs/06-security.md) | Auth flow, RBAC matrix, ERP flexibility |
| [07-api.md](docs/07-api.md) | Complete endpoint reference |
| [09-deployment.md](docs/09-deployment.md) | Docker build, env vars, production |

---

## Production

```bash
# Additional required env vars
DOMAIN=robita.iiita.ac.in
CERTBOT_EMAIL=admin@iiita.ac.in
SMTP_HOST=<smtp-server>
SMTP_USER=<smtp-user>
SMTP_PASS=<smtp-password>

docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
docker compose exec backend alembic upgrade head
```

The production overlay adds nginx TLS (Let's Encrypt), removes host port bindings for DB and MinIO, and runs the backend with multiple Uvicorn workers.

---

## License

Internal project — Centre for Intelligent Robotics, IIIT-Allahabad.
