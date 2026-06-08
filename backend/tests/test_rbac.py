"""
Permission matrix tests — verifies that each role can only reach the
endpoints allowed in rbac.ROLE_PERMISSIONS.
"""
import io
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio(loop_scope="session")


# ── Helpers ───────────────────────────────────────────────────────────────────

NOTICE_BODY = {"title": "RBAC Test Notice", "body": "body text", "category": "Announcement", "pinned": False}
NEWS_BODY    = {"title": "RBAC Test Article", "excerpt": "x", "body": "body", "author": "Test", "category": "Announcement"}


async def _create_notice(client, headers):
    r = await client.post("/api/notices", json=NOTICE_BODY, headers=headers)
    return r


async def _create_news(client, headers):
    r = await client.post("/api/news", json=NEWS_BODY, headers=headers)
    return r


async def _upload_resource(client, headers):
    data = {"title": "rbac-test", "resource_type": "notes"}
    files = {"file": ("test.txt", io.BytesIO(b"hello"), "text/plain")}
    r = await client.post("/api/resources", data=data, files=files, headers=headers)
    return r


# ── Notice create ─────────────────────────────────────────────────────────────

class TestNoticeCreate:
    @pytest.mark.parametrize("role,expected", [
        ("student",  403),
        ("rg_lead",  403),
        ("mc",       201),
        ("mod",      201),
        ("pres",     201),
        ("admin",    201),
    ])
    async def test_notice_create(self, client: AsyncClient, h, role, expected):
        r = await _create_notice(client, h[role])
        assert r.status_code == expected, f"{role}: got {r.status_code}, want {expected}"


# ── Notice delete ─────────────────────────────────────────────────────────────

class TestNoticeDelete:
    @pytest.fixture(autouse=True)
    async def _notice(self, client: AsyncClient, h):
        r = await _create_notice(client, h["mod"])
        assert r.status_code == 201
        self.notice_id = r.json()["id"]

    @pytest.mark.parametrize("role,expected", [
        ("student",  403),
        ("rg_lead",  403),
        ("mc",       403),
        ("mod",      204),
    ])
    async def test_notice_delete(self, client: AsyncClient, h, role, expected):
        r = await client.delete(f"/api/notices/{self.notice_id}", headers=h[role])
        assert r.status_code == expected, f"{role}: got {r.status_code}"

    async def test_president_can_delete(self, client: AsyncClient, h):
        r = await _create_notice(client, h["mod"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/notices/{nid}", headers=h["pres"])).status_code == 204

    async def test_admin_can_delete(self, client: AsyncClient, h):
        r = await _create_notice(client, h["mod"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/notices/{nid}", headers=h["admin"])).status_code == 204


# ── News create ───────────────────────────────────────────────────────────────

class TestNewsCreate:
    @pytest.mark.parametrize("role,expected", [
        ("student",  403),
        ("rg_lead",  403),
        ("mc",       201),
        ("mod",      201),
        ("pres",     201),
        ("admin",    201),
    ])
    async def test_news_create(self, client: AsyncClient, h, role, expected):
        r = await _create_news(client, h[role])
        assert r.status_code == expected, f"{role}: got {r.status_code}"


# ── News delete ───────────────────────────────────────────────────────────────

class TestNewsDelete:
    @pytest.mark.parametrize("role,expected", [
        ("student",  403),
        ("rg_lead",  403),
        ("mc",       403),
        ("mod",      204),
        ("pres",     204),
        ("admin",    204),
    ])
    async def test_news_delete(self, client: AsyncClient, h, role, expected):
        r = await _create_news(client, h["admin"])
        assert r.status_code == 201
        nid = r.json()["id"]
        d = await client.delete(f"/api/news/{nid}", headers=h[role])
        assert d.status_code == expected, f"{role}: got {d.status_code}"


# ── Resource upload ───────────────────────────────────────────────────────────

class TestResourceUpload:
    @pytest.mark.parametrize("role,expected", [
        ("student",  403),
        ("rg_lead",  201),
        ("mc",       201),
        ("mod",      201),
        ("pres",     201),
        ("admin",    201),
    ])
    async def test_resource_upload(self, client: AsyncClient, h, role, expected):
        r = await _upload_resource(client, h[role])
        assert r.status_code == expected, f"{role}: got {r.status_code}"


# ── Member invite scope ───────────────────────────────────────────────────────

class TestMemberInviteScope:
    async def test_student_cannot_invite(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-001"},
            headers=h["student"])
        assert r.status_code == 403

    async def test_mc_cannot_invite(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-001"},
            headers=h["mc"])
        assert r.status_code == 403

    async def test_rg_lead_can_invite_own_group(self, client: AsyncClient, h):
        # tu-target is not yet in tg-001
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-001"},
            headers=h["rg_lead"])
        # 201 or 409 (if already invited from a previous run)
        assert r.status_code in (201, 409)

    async def test_rg_lead_cannot_invite_to_other_group(self, client: AsyncClient, h):
        # rg_lead is in tg-001, tries to invite to tg-002
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-002"},
            headers=h["rg_lead"])
        assert r.status_code == 403

    async def test_president_can_invite_any_group(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "mc@t.com", "research_group_id": "tg-002"},
            headers=h["pres"])
        assert r.status_code in (201, 409)


# ── Profile edit-any ──────────────────────────────────────────────────────────

class TestProfileEditAny:
    @pytest.mark.parametrize("role,expected", [
        ("student",  403),
        ("rg_lead",  403),
        ("mc",       403),
        ("mod",      403),
        ("pres",     200),  # cir_head holds PROFILE_EDIT_ANY
        ("admin",    200),
    ])
    async def test_edit_others_profile(self, client: AsyncClient, h, role, expected):
        r = await client.patch("/api/profile/tu-student",
            json={"bio": "admin override"},
            headers=h[role])
        assert r.status_code == expected, f"{role}: got {r.status_code}"


# ── Unauthenticated access ────────────────────────────────────────────────────

class TestUnauthenticated:
    async def test_notices_requires_auth(self, client: AsyncClient):
        r = await client.get("/api/notices")
        assert r.status_code == 401

    async def test_resources_requires_auth(self, client: AsyncClient):
        r = await client.get("/api/resources")
        assert r.status_code == 401

    async def test_news_is_public(self, client: AsyncClient):
        r = await client.get("/api/news")
        assert r.status_code == 200

    async def test_public_profile_is_public(self, client: AsyncClient):
        r = await client.get("/api/profile/tu-student")
        assert r.status_code == 200
