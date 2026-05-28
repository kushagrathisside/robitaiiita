"""
Shared fixtures for all test modules.

Requires a PostgreSQL test database. Set DATABASE_URL_TEST or let it default to:
  postgresql+asyncpg://robita:robita_dev_pw@localhost:5432/robita_test

Create the DB once:
  psql -U robita -h localhost -c "CREATE DATABASE robita_test;"
"""
import asyncio
import os

# Disable rate limiting and secret-key guard BEFORE importing anything from app
os.environ.setdefault("RATE_LIMIT_ENABLED", "false")
os.environ.setdefault("SECRET_KEY", "test_secret_key_not_for_production_use")

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

from app.main import app
from app.database import Base, get_db
from app.dependencies import hash_password, create_access_token
from app.models.user import User, UserRole
from app.models.research_group import ResearchGroup
from app.models.member import Member

TEST_DB_URL = os.getenv(
    "DATABASE_URL_TEST",
    "postgresql+asyncpg://robita:robita_dev_pw@localhost:5432/robita_test",
)

_engine = create_async_engine(TEST_DB_URL, echo=False)
_Session = async_sessionmaker(_engine, expire_on_commit=False)


# ── Test data ─────────────────────────────────────────────────────────────────
# Two research groups so we can test cross-group scope checks.

TEST_GROUPS = [
    {"id": "tg-001", "name": "Test Group Alpha", "short_name": "TGA",
     "domain": "Testing", "description": "Test group A.", "supervisor": "Test Prof",
     "tags": ["test"], "status": "active", "formed": "2024"},
    {"id": "tg-002", "name": "Test Group Beta", "short_name": "TGB",
     "domain": "Testing", "description": "Test group B.", "supervisor": "Test Prof",
     "tags": ["test"], "status": "active", "formed": "2024"},
]

# (id, name, email, password, role, research_group_id)
TEST_USERS = [
    ("tu-student",  "Test Student",    "student@t.local",  "pass", UserRole.student,            "tg-001"),
    ("tu-rglead",   "Test RG Lead",    "rglead@t.local",   "pass", UserRole.research_group_lead, "tg-001"),
    ("tu-rglead2",  "Test RG Lead 2",  "rglead2@t.local",  "pass", UserRole.research_group_lead, "tg-002"),
    ("tu-mc",       "Test MC",         "mc@t.local",       "pass", UserRole.management_committee, None),
    ("tu-mod",      "Test Moderator",  "mod@t.local",      "pass", UserRole.moderator,           None),
    ("tu-pres",     "Test President",  "pres@t.local",     "pass", UserRole.president,           None),
    ("tu-admin",    "Test Admin",      "admin@t.local",    "pass", UserRole.admin,               None),
    # Extra user — target of invite/profile edit tests
    ("tu-target",   "Test Target",     "target@t.local",   "pass", UserRole.student,             None),
]

# Role key → user ID, for convenience in tests
ROLE_ID = {u[4].value: u[0] for u in TEST_USERS}
# Nicer aliases
U = {
    "student": "tu-student",
    "rg_lead": "tu-rglead",
    "rg_lead2": "tu-rglead2",
    "mc": "tu-mc",
    "mod": "tu-mod",
    "pres": "tu-pres",
    "admin": "tu-admin",
    "target": "tu-target",
}


# ── DB override ───────────────────────────────────────────────────────────────

async def _override_get_db():
    async with _Session() as session:
        yield session

app.dependency_overrides[get_db] = _override_get_db


# ── Session-scoped fixtures ───────────────────────────────────────────────────

@pytest_asyncio.fixture(scope="session", autouse=True)
async def setup_database():
    """Create all tables, seed test data, yield, then drop everything."""
    async with _engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    async with _Session() as session:
        # Research groups
        for g in TEST_GROUPS:
            session.add(ResearchGroup(**g))

        # Users + Members
        for uid, name, email, pw, role, gid in TEST_USERS:
            session.add(User(
                id=uid, name=name, email=email,
                hashed_password=hash_password(pw),
                role=role, research_group_id=gid, is_active=True,
                skills=[], publications=[], achievements=[],
            ))
            if gid:
                session.add(Member(
                    id=f"m-{uid}", user_id=uid, name=name, email=email,
                    research_group_id=gid, role=role.value,
                ))

        await session.commit()

    yield

    async with _engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture(scope="session")
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c


def _bearer(user_id: str) -> dict:
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


@pytest.fixture(scope="session")
def h():
    """Auth headers keyed by role alias. h()['student'], h()['admin'], etc."""
    return {key: _bearer(uid) for key, uid in U.items()}
