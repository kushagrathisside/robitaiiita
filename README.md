# Robita Portal

**The official web portal of Robita — the student-led research organisation of IIIT-Allahabad, operating under the Centre for Intelligent Robotics (CIR).**

---

## CIR and Robita

**CIR (Centre for Intelligent Robotics)** is the parent academic and administrative entity at IIIT-Allahabad. Founded in 2001 by Prof. G.C. Nandi, CIR holds institutional ownership of all hardware, infrastructure, funding, and intellectual property. The Head of CIR (faculty) is the supreme authority.

**Robita** is the official student-led research organisation operating strictly under CIR's umbrella. Robita manages the day-to-day operational custody of resources and coordinates its Research Groups, but it is not an independent legal or financial entity — CIR owns everything.

Robita is governed by a constitutional separation of powers:
- **Research Authority** — Research Groups, Moderator, and CIR Faculty. Autonomous over technical direction and scientific methodology.
- **Operational Authority** — President and Management Committee. Handle logistics, events, documentation, and communications. Cannot interfere in Research Group decisions.

This portal serves both surfaces:
- A **public website** showcasing CIR's research output, groups, and news.
- A **private member portal** providing Robita's operational workspace.

---

## Features

**Public website**
- Research group pages with live member counts, supervisor info, and research keywords
- Member profiles — bio, skills, publications (with DOI import), achievements
- News and announcements
- Group-level publication listing aggregated from member profiles

**Member portal** (login required)
- Notice board with server-side per-user read tracking and pinning
- Resource hub — upload (progress tracker), search, and download academic materials
- Research group workspace — members, projects, monthly updates to Moderator
- People directory with full-text search across members, resources, notices, and news
- Events and seminar calendar
- DOI-based publication import (CrossRef API)

**CIR Head / Admin**
- User management — create accounts, assign roles, reset passwords
- CMS editor for public page content (hero text, about sections, etc.)
- Full audit trail of all write actions

**Auth**
- JWT access tokens (15 min) + rotating refresh tokens (30 day, HttpOnly cookie)
- bcrypt password hashing with optional forgot-password email flow
- `auth_provider` field ready for future IIITA ERP/SSO integration — disables Robita-managed passwords for externally-authenticated accounts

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
| Email | aiosmtplib (SMTP, graceful fallback when unconfigured) |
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

cp .env.example .env
# Edit .env — set at minimum:
#   POSTGRES_PASSWORD, SECRET_KEY, S3_SECRET_KEY

docker compose up --build

docker compose exec backend alembic upgrade head
docker compose exec backend python seed.py
```

| Service | URL |
|---|---|
| Portal | http://localhost |
| API docs | http://localhost:8000/api/docs |
| MinIO console | http://localhost:9001 |

> **WSL2 / institutional network:** Outbound HTTP from the host is intercepted by the institutional proxy. Test the API from inside the container instead:
> ```bash
> docker compose exec backend python3 -c "import httpx; print(httpx.get('http://localhost:8000/health').json())"
> ```

### Demo accounts (seed data)

| Role | Who | Email | Password |
|---|---|---|---|
| Admin | Technical administrator | admin@robita.iiita.ac.in | admin@robita123 |
| CIR Head | Prof. G.C. Nandi (faculty) | gcnandi@iiita.ac.in | faculty123 |
| Faculty | Dr. Rahul Kala | rahulkala@iiita.ac.in | faculty123 |
| Moderator | Rohan Mishra (PhD) | rohan.mishra@iiita.ac.in | password123 |
| Management Committee — President | Meera Bose | meera.bose@iiita.ac.in | password123 |
| Management Committee — Events Lead | Aisha Khan | aisha.khan@iiita.ac.in | password123 |
| Research Group Lead | Kushagra Srivastava | kushagra@iiita.ac.in | password123 |
| Student | Kavya Iyer | kavya.iyer@iiita.ac.in | password123 |
| Alumni | Arjun Sharma | arjun.s.alumni@iiita.ac.in | alumni123 |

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

## Role Hierarchy

Robita's governance is a strict separation between Research Authority and Operational Authority.

| Role | Who | Key portal capabilities |
|---|---|---|
| **CIR Head** | Head of CIR — a faculty member (e.g. Prof. G.C. Nandi) | CONTENT_EDIT, USER_MANAGE, MEMBER_INVITE/REMOVE/PROMOTE, all content; ultimate institutional authority |
| **Moderator** | PhD student or faculty appointed by CIR Head | Oversees all groups, reviews monthly updates, elevated content access, bypasses group-scope checks |
| **Management Committee** | President + 7 portfolio leads (operational authority) | NOTICE_CREATE, NEWS_CREATE, RESOURCE_UPLOAD; `position_title` stores portfolio (e.g. "President", "Events & Academic Activities Lead") |
| **Research Group Lead** | Elected student lead of a specific group | GROUP_UPDATE, PROJECT_MANAGE, MEMBER_INVITE — scope-restricted to own group |
| **Faculty** | CIR faculty supervisors | RESOURCE_UPLOAD, NEWS_CREATE, faculty profile (department, designation, research interests) |
| **Student** | Active IIIT-A student members | NOTICE_READ, browse and download resources |
| **Alumni** | Graduated / external collaborators | Edit own profile, alumni profile (company, position) — no governance rights |
| **Admin** | Technical portal administrator | All permissions + USER_MANAGE |

**President:** An M.Tech student elected as executive operational head of the Management Committee. Held as `management_committee` role with `position_title = "President"`. Also serves as lead of the Institutional Research Registry (IRR).

**Separation of powers:** Management Committee (operational authority) cannot interfere in Research Group technical decisions. Research Groups operate with full internal autonomy on scientific direction. Moderator can observe but not direct.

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
│   ├── alembic/versions/  # 4 migrations (0001–0004)
│   └── wheels/          # Pre-downloaded Python wheels (offline Docker build)
│
├── frontend/
│   ├── src/
│   │   ├── pages/public/   # 15 public pages
│   │   ├── pages/portal/   # 10 authenticated pages
│   │   ├── components/     # UI primitives + layout
│   │   └── lib/api.js      # Axios client + all API modules
│   └── node_modules/    # Pre-installed (offline Docker build)
│
├── .github/workflows/ci.yml  # pytest + ESLint + Vite build gate on PR
├── docs/                     # Architecture, API, DB, security documentation
├── MANUAL.md                 # Operator reference
├── FEATURES.md               # User-facing feature guide
└── upgradations.md           # Upgrade tracker and roadmap
```

---

## Development

### Backend hot-reload

```bash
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
cd frontend && npm install <package>
docker compose up --build frontend
```

The frontend Dockerfile copies `node_modules/` from the host build context — no npm registry access needed inside Docker (WSL2 workaround).

### Migrations

```bash
docker compose exec backend alembic upgrade head

# Generate after a model change
docker compose exec backend alembic revision --autogenerate -m "describe change"
```

---

## Documentation

| File | Contents |
|---|---|
| [docs/01-overview.md](docs/01-overview.md) | Repo layout, tech stack |
| [docs/02-architecture.md](docs/02-architecture.md) | Service topology, request flows, design decisions |
| [docs/03-backend.md](docs/03-backend.md) | Module reference, models, routers |
| [docs/04-frontend.md](docs/04-frontend.md) | Routing, pages, API client |
| [docs/05-database.md](docs/05-database.md) | Full schema (19 tables), migration history |
| [docs/06-security.md](docs/06-security.md) | Auth flow, RBAC matrix, ERP flexibility |
| [docs/07-api.md](docs/07-api.md) | Complete endpoint reference |
| [docs/09-deployment.md](docs/09-deployment.md) | Docker build, env vars, production stack |
| [MANUAL.md](MANUAL.md) | Operator quick-reference |
| [FEATURES.md](FEATURES.md) | User-facing feature guide |
| [upgradations.md](upgradations.md) | Upgrade tracker and roadmap |

---

## Production

```bash
# Additional required env vars
DOMAIN=robita.iiita.ac.in
CERTBOT_EMAIL=admin@iiita.ac.in
SMTP_HOST=<smtp-relay>
SMTP_USER=<address>
SMTP_PASS=<password>

docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
docker compose exec backend alembic upgrade head
```

nginx TLS (Let's Encrypt), no host-exposed ports for DB or MinIO, multiple Uvicorn workers.

---

*Centre for Intelligent Robotics · IIIT-Allahabad*
