# Robita CIR Portal — Project Overview

**Robita** is the Centre for Intelligent Robotics (CIR) at IIIT-Allahabad. This repository contains the full-stack web portal: a public-facing website and a private member portal for students, faculty, alumni, research group leads, and administrators.

---

## Repository Layout

```
robitaiiita-portal/
├── backend/                  # FastAPI async Python API
│   ├── app/
│   │   ├── models/           # SQLAlchemy ORM models (18 files)
│   │   ├── routers/          # FastAPI route handlers (19 files)
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── config.py         # Settings (pydantic-settings, .env-driven)
│   │   ├── database.py       # Async engine + session factory + async_session_factory
│   │   ├── dependencies.py   # Shared FastAPI Depends (auth, hashing)
│   │   ├── rbac.py           # Role-based access control (9 roles)
│   │   ├── storage.py        # File storage abstraction (local / MinIO)
│   │   ├── audit.py          # Audit log helper
│   │   ├── email.py          # Async SMTP helper (aiosmtplib) + HTML templates
│   │   ├── jobs.py           # arq background job functions
│   │   ├── worker.py         # arq WorkerSettings + cron schedule
│   │   ├── limiter.py        # slowapi instance
│   │   └── main.py           # App factory, middleware, all router registration
│   ├── alembic/versions/
│   │   ├── 0001_initial_schema.py
│   │   ├── 0002_security_and_integrity.py
│   │   ├── 0003_extended_schema.py
│   │   ├── 0004_auth_provider_and_password_reset.py
│   │   ├── 0005_events_and_public_api.py
│   │   └── 0006_lab_assistant_and_registries.py
│   ├── tests/                # pytest-asyncio test suite
│   ├── wheels/               # Pre-downloaded Python wheels (offline Docker build)
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/                 # React 19 + Vite 8 SPA
│   ├── src/
│   │   ├── pages/
│   │   │   ├── public/       # 17 public pages (all live-API wired)
│   │   │   └── portal/       # 13 authenticated portal pages
│   │   ├── components/
│   │   │   ├── layout/       # Navbar (with forgot-password), Footer, Layout
│   │   │   ├── portal/       # Sidebar (search bar), PortalLayout
│   │   │   └── ui/           # Button, Badge, Modal, Toast, Avatar, Skeleton…
│   │   ├── context/          # AuthContext (JWT + mock fallback)
│   │   ├── lib/              # api.js — Axios client + all domain API modules
│   │   └── hooks/            # usePermission
│   └── Dockerfile            # node:22-slim builder, nginx:stable-alpine server
│
├── .github/workflows/
│   └── ci.yml                # pytest + ESLint + Vite build on PR/push
│
├── nginx/
│   └── nginx.prod.conf       # Production nginx (TLS termination, proxy)
│
├── docs/                     # This documentation
├── docker-compose.yml        # 7-service dev stack
├── docker-compose.prod.yml   # Production overlay
├── MANUAL.md                 # Operator quick-reference
├── FEATURES.md               # User-facing feature guide
├── upgradations.md           # Upgrade tracker and wave plan
├── .env.example              # All environment variables with descriptions
└── .gitignore
```

---

## Tech Stack at a Glance

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router v7, Tailwind CSS, Axios |
| Backend | FastAPI, Python 3.12, Uvicorn |
| ORM | SQLAlchemy 2.0 (asyncio), asyncpg driver |
| Database | PostgreSQL 16 |
| Migrations | Alembic (6 migrations, head = 0006) |
| Auth | JWT HS256 (15 min) + refresh token rotation (HttpOnly cookie, 30 day) |
| Auth providers | `local` (Robita bcrypt) · `erp` (IIITA ERP, future) · `sso` (SAML/OAuth, future) |
| RBAC | 9 roles (Student → Admin), 19 permissions, scoped checks |
| Rate Limiting | slowapi (5/min login, 3/min forgot-password) |
| Email | aiosmtplib (async SMTP, graceful fallback when unconfigured) |
| Job Queue | arq (async, Redis-backed) + nightly cron jobs |
| File Storage | Local disk (dev) / MinIO S3-compatible (prod) |
| Containers | Docker + Docker Compose (7 services) |
| CI | GitHub Actions (pytest + ESLint + Vite build) |
| Prod TLS | nginx + Let's Encrypt (Certbot) |
| Tests | pytest-asyncio, httpx ASGI transport |

---

## Quick Start (Development)

```bash
# 1. Configure
cp .env.example .env
# Edit .env — minimum: POSTGRES_PASSWORD, SECRET_KEY, S3_SECRET_KEY

# 2. Build and start all 7 services
docker compose up --build

# 3. Apply all 6 migrations
docker compose exec backend alembic upgrade head

# 4. Seed demo data
docker compose exec backend python seed.py

# 5. Access
#   Frontend:       http://localhost          (institutional proxy may intercept)
#   API docs:       http://localhost:8000/api/docs
#   MinIO console:  http://localhost:9001  (minioadmin / minioadmin)
#
# WSL2 note: test API from inside the container to avoid proxy interception:
#   docker compose exec backend python3 -c "import httpx; ..."
```

See [MANUAL.md](../MANUAL.md) for the full operator reference.

---

## Documentation Index

| File | Contents |
|---|---|
| [02-architecture.md](02-architecture.md) | Service topology, request flows, design decisions |
| [03-backend.md](03-backend.md) | Backend modules, models, routers deep-dive |
| [04-frontend.md](04-frontend.md) | Frontend routing, pages, API client |
| [05-database.md](05-database.md) | Full schema, 19 tables, migration history |
| [06-security.md](06-security.md) | Auth flow, RBAC matrix, ERP flexibility |
| [07-api.md](07-api.md) | Complete API endpoint reference |
| [08-testing.md](08-testing.md) | Test suite, fixtures, how to run |
| [09-deployment.md](09-deployment.md) | Docker build, env vars, production stack |
