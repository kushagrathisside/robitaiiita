# Robita CIR Portal — Project Overview

**Robita** is the Centre for Intelligent Robotics (CIR) at IIIT-Allahabad. This repository contains the full-stack web portal: a public-facing website and a private member portal for students, research group leads, and administrators.

---

## Repository Layout

```
robitaiiita-portal/
├── backend/                  # FastAPI async Python API
│   ├── app/                  # Application code
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── routers/          # FastAPI route handlers (one file per domain)
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── config.py         # Settings (pydantic-settings, .env-driven)
│   │   ├── database.py       # Async engine + session factory
│   │   ├── dependencies.py   # Shared FastAPI Depends (auth, hashing)
│   │   ├── rbac.py           # Role-based access control
│   │   ├── storage.py        # File storage abstraction (local vs MinIO)
│   │   ├── audit.py          # Audit log helper
│   │   ├── limiter.py        # Shared slowapi rate-limiter instance
│   │   └── main.py           # App factory, middleware, health endpoints
│   ├── alembic/              # Database schema migrations
│   │   └── versions/
│   │       ├── 0001_initial_schema.py
│   │       └── 0002_security_and_integrity.py
│   ├── tests/                # pytest async test suite
│   ├── wheels/               # Pre-downloaded Python wheels (WSL2 DNS workaround)
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/                 # React 18 + Vite SPA
│   ├── src/
│   │   ├── pages/
│   │   │   ├── public/       # 13 public-facing pages
│   │   │   └── portal/       # 8 authenticated portal pages
│   │   ├── components/
│   │   │   ├── layout/       # Navbar, Footer, Layout wrapper
│   │   │   ├── portal/       # Sidebar, PortalLayout, portal cards
│   │   │   └── ui/           # Reusable UI primitives
│   │   ├── context/          # AuthContext (JWT + mock mode)
│   │   ├── lib/              # api.js (Axios client + domain API modules)
│   │   ├── hooks/            # usePermission hook
│   │   └── data/             # Static seed data (offline dev fallback)
│   └── Dockerfile
│
├── nginx/
│   └── nginx.prod.conf       # Production nginx (TLS termination, proxy)
│
├── docs/                     # This documentation
├── docker-compose.yml        # Development stack
├── docker-compose.prod.yml   # Production stack
├── MANUAL.md                 # Operator quick-reference
├── .env.example              # Environment variable template
└── .gitignore
```

---

## Tech Stack at a Glance

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6, Axios |
| Backend | FastAPI, Python 3.12, Uvicorn |
| ORM | SQLAlchemy 2.0 (asyncio), asyncpg driver |
| Database | PostgreSQL 16 |
| Migrations | Alembic |
| Auth | JWT HS256 (access) + refresh token rotation (HttpOnly cookie) |
| RBAC | Custom `Permission` + `ROLE_PERMISSIONS` matrix |
| Rate Limiting | slowapi (starlette middleware) |
| File Storage | Local disk (dev) / MinIO S3-compatible (prod) |
| Containers | Docker + Docker Compose |
| Prod TLS | nginx + Let's Encrypt (Certbot) |
| Tests | pytest-asyncio, httpx ASGI transport |

---

## Quick Start (Development)

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env — set POSTGRES_PASSWORD, SECRET_KEY, and S3_SECRET_KEY at minimum

# 2. Build and start
docker compose up --build

# 3. Apply migrations
docker compose exec backend alembic upgrade head

# 4. Seed demo data
docker compose exec backend python -m app.scripts.seed

# 5. Access
#   Frontend:       http://localhost
#   API docs:       http://localhost:8000/api/docs
#   MinIO console:  http://localhost:9001  (minioadmin / minioadmin)
```

See [MANUAL.md](../MANUAL.md) for the full operator reference.

---

## Documentation Index

| File | Contents |
|---|---|
| [02-architecture.md](02-architecture.md) | System architecture, service interactions, design decisions |
| [03-backend.md](03-backend.md) | Backend modules deep-dive |
| [04-frontend.md](04-frontend.md) | Frontend structure, routing, data flow |
| [05-database.md](05-database.md) | Schema, relationships, migration history |
| [06-security.md](06-security.md) | Auth flow, RBAC matrix, hardening decisions |
| [07-api.md](07-api.md) | Full API endpoint reference |
| [08-testing.md](08-testing.md) | Test suite, fixtures, how to run |
| [09-deployment.md](09-deployment.md) | Docker build, dev vs prod, env vars |
