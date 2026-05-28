# Testing

## Stack

- **pytest** with `pytest-asyncio` for async test support
- **httpx** `AsyncClient` with `ASGITransport` — tests run against the real ASGI app in-process (no server needed)
- **PostgreSQL test database** — tests run against a real DB (no mocking)
- Test database URL: `DATABASE_URL_TEST` env var (default: `postgresql+asyncpg://robita:robita_dev_pw@localhost:5432/robita_test`)

---

## Running Tests

```bash
# Inside the container (DB already running)
docker compose exec backend bash -c "pip install pytest pytest-asyncio httpx && pytest tests/ -v"

# Or with a local Python env pointed at the DB container
DATABASE_URL_TEST=postgresql+asyncpg://robita:robita_dev_pw@localhost:5433/robita_test \
pytest backend/tests/ -v

# Run a single file
pytest backend/tests/test_auth.py -v

# Run a single test
pytest backend/tests/test_notices.py::test_list_requires_auth -v
```

Create the test DB first (one-time):
```bash
psql -h localhost -p 5433 -U robita -c "CREATE DATABASE robita_test;"
```

---

## Test Files

| File | Tests | Coverage area |
|---|---|---|
| `conftest.py` | — | Shared fixtures, test data, DB override |
| `test_auth.py` | ~12 | Login, token, /me, bad credentials |
| `test_rbac.py` | ~10 | Permission matrix verification across all roles |
| `test_notices.py` | 27 | List auth, pinned order, CRUD per role, ownership scope, mark-read |
| `test_news.py` | 28 | Public list/get, create/update/delete per role, 404 handling |
| `test_members.py` | 23 | Public list, group filter, invite flow, cross-group blocking, duplicate 409, remove |
| `test_profiles.py` | ~15 | Public get, me patch, avatar upload, admin edit, field validation |
| `test_resources.py` | 27 | Auth requirement, upload (role-gated), download (404, streaming), delete (owner/elevated) |

Total: ~142 tests

---

## Fixtures (`conftest.py`)

### Database setup

`setup_database` is a session-scoped autouse fixture:
1. Drops all tables (clean slate)
2. Creates all tables via `Base.metadata.create_all`
3. Seeds test users and research groups
4. Yields
5. Drops all tables on teardown

The app's `get_db` dependency is overridden to use the test session factory: `app.dependency_overrides[get_db] = _override_get_db`.

### Test Data

**Research groups**:
- `tg-001` — Test Group Alpha
- `tg-002` — Test Group Beta

**Users** (one per role, two RG leads for cross-group scope tests):

| Alias | Role | Group |
|---|---|---|
| `student` | Student | tg-001 |
| `rg_lead` | Research Group Lead | tg-001 |
| `rg_lead2` | Research Group Lead | tg-002 |
| `mc` | Management Committee | — |
| `mod` | Moderator | — |
| `pres` | President | — |
| `admin` | Admin | — |
| `target` | Student | — (invite target) |

### Fixtures available in tests

| Fixture | Type | Scope | Purpose |
|---|---|---|---|
| `client` | `AsyncClient` | session | ASGI test client |
| `h` | `dict[str, dict]` | session | Auth headers keyed by role alias |

Usage:
```python
async def test_something(client, h):
    r = await client.get("/api/notices", headers=h["student"])
    assert r.status_code == 200

    r = await client.get("/api/notices")  # no auth
    assert r.status_code == 403
```

The `h` fixture uses `create_access_token(user_id)` directly — no real login needed, which keeps tests fast and deterministic.

---

## Environment for Tests

`conftest.py` sets these before any app import:

```python
os.environ.setdefault("RATE_LIMIT_ENABLED", "false")
os.environ.setdefault("SECRET_KEY", "test_secret_key_not_for_production_use")
```

- `RATE_LIMIT_ENABLED=false` disables the 5/minute login rate limit and the startup secret-key guard
- `SECRET_KEY` is a known test value so `create_access_token` in conftest produces verifiable tokens

---

## Test Patterns

### Role matrix tests (used in `test_notices.py`, `test_resources.py`, etc.)

```python
@pytest.mark.parametrize("role,expected", [
    ("student", 403),
    ("rg_lead", 403),
    ("mc", 201),
    ("mod", 201),
    ("pres", 201),
    ("admin", 201),
])
async def test_create_notice_role(client, h, role, expected):
    r = await client.post("/api/notices", json={...}, headers=h[role])
    assert r.status_code == expected
```

### Ownership scope tests

```python
async def test_mc_cannot_edit_others_notice(client, h):
    # MC creates their own notice
    r = await client.post("/api/notices", json={...}, headers=h["mc"])
    notice_id = r.json()["id"]

    # Another MC tries to edit it — should be 403
    r = await client.patch(f"/api/notices/{notice_id}", json={...}, headers=h["mc2"])
    assert r.status_code == 403

    # Moderator (elevated) can edit it
    r = await client.patch(f"/api/notices/{notice_id}", json={...}, headers=h["mod"])
    assert r.status_code == 200
```

### Cross-group invite blocking

```python
async def test_rglead_cannot_invite_to_other_group(client, h):
    r = await client.post("/api/members/invite", json={
        "email": "target@t.local",
        "research_group_id": "tg-002"   # not rg_lead's group
    }, headers=h["rg_lead"])
    assert r.status_code == 403
```
