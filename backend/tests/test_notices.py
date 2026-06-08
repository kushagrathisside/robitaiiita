"""Tests for /api/notices/* endpoints."""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio(loop_scope="session")


NOTICE_BODY = {
    "title": "Test Notice",
    "body": "Notice body text.",
    "category": "Announcement",
    "pinned": False,
}

PINNED_BODY = {
    "title": "Pinned Notice",
    "body": "This is pinned.",
    "category": "Event",
    "pinned": True,
}


class TestListNotices:
    async def test_list_requires_auth(self, client: AsyncClient):
        r = await client.get("/api/notices")
        assert r.status_code == 401

    async def test_list_returns_notices(self, client: AsyncClient, h):
        # Create one first so list is non-empty
        await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        r = await client.get("/api/notices", headers=h["student"])
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    async def test_list_pinned_first(self, client: AsyncClient, h):
        await client.post("/api/notices", json=PINNED_BODY, headers=h["mod"])
        await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        r = await client.get("/api/notices", headers=h["student"])
        notices = r.json()
        pinned = [n for n in notices if n["pinned"]]
        unpinned = [n for n in notices if not n["pinned"]]
        # All pinned items must appear before unpinned items
        if pinned and unpinned:
            last_pinned_idx = max(notices.index(n) for n in pinned)
            first_unpinned_idx = min(notices.index(n) for n in unpinned)
            assert last_pinned_idx < first_unpinned_idx

    async def test_list_fields_present(self, client: AsyncClient, h):
        await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        r = await client.get("/api/notices", headers=h["student"])
        item = r.json()[0]
        for field in ("id", "title", "body", "category", "pinned", "created_at"):
            assert field in item, f"Missing field: {field}"


class TestCreateNotice:
    async def test_mc_can_create(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mc"])
        assert r.status_code == 201
        body = r.json()
        assert body["title"] == NOTICE_BODY["title"]

    async def test_mod_can_create(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        assert r.status_code == 201

    async def test_pres_can_create(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["pres"])
        assert r.status_code == 201

    async def test_admin_can_create(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["admin"])
        assert r.status_code == 201

    async def test_student_cannot_create(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["student"])
        assert r.status_code == 403

    async def test_rg_lead_cannot_create(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["rg_lead"])
        assert r.status_code == 403

    async def test_create_unauthenticated(self, client: AsyncClient):
        r = await client.post("/api/notices", json=NOTICE_BODY)
        assert r.status_code == 401

    async def test_create_missing_title_rejected(self, client: AsyncClient, h):
        r = await client.post("/api/notices",
            json={"body": "no title", "category": "Announcement"},
            headers=h["mod"])
        assert r.status_code == 422

    async def test_created_notice_has_poster_info(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        body = r.json()
        assert body["posted_by"] is not None
        assert body["posted_by_role"] is not None


class TestUpdateNotice:
    @pytest.fixture(autouse=True)
    async def _notice(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mc"])
        assert r.status_code == 201
        self.notice_id = r.json()["id"]

    async def test_mod_can_update_any(self, client: AsyncClient, h):
        r = await client.patch(f"/api/notices/{self.notice_id}",
            json={**NOTICE_BODY, "title": "Updated by Mod"},
            headers=h["mod"])
        assert r.status_code == 200
        assert r.json()["title"] == "Updated by Mod"

    async def test_mc_can_update_own(self, client: AsyncClient, h):
        r = await client.patch(f"/api/notices/{self.notice_id}",
            json={**NOTICE_BODY, "title": "Updated by MC"},
            headers=h["mc"])
        assert r.status_code == 200

    async def test_mc_cannot_update_others(self, client: AsyncClient, h):
        # Create notice owned by mod
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        mod_notice_id = r.json()["id"]
        r = await client.patch(f"/api/notices/{mod_notice_id}",
            json={**NOTICE_BODY, "title": "MC override"},
            headers=h["mc"])
        assert r.status_code == 403

    async def test_update_nonexistent_404(self, client: AsyncClient, h):
        r = await client.patch("/api/notices/nonexistent-id",
            json=NOTICE_BODY, headers=h["mod"])
        assert r.status_code == 404

    async def test_student_cannot_update(self, client: AsyncClient, h):
        r = await client.patch(f"/api/notices/{self.notice_id}",
            json=NOTICE_BODY, headers=h["student"])
        assert r.status_code == 403


class TestDeleteNotice:
    @pytest.fixture(autouse=True)
    async def _notice(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        assert r.status_code == 201
        self.notice_id = r.json()["id"]

    async def test_mod_can_delete(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/notices/{nid}", headers=h["mod"])).status_code == 204

    async def test_pres_can_delete(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/notices/{nid}", headers=h["pres"])).status_code == 204

    async def test_admin_can_delete(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/notices/{nid}", headers=h["admin"])).status_code == 204

    async def test_mc_cannot_delete(self, client: AsyncClient, h):
        assert (await client.delete(f"/api/notices/{self.notice_id}", headers=h["mc"])).status_code == 403

    async def test_student_cannot_delete(self, client: AsyncClient, h):
        assert (await client.delete(f"/api/notices/{self.notice_id}", headers=h["student"])).status_code == 403

    async def test_delete_nonexistent_404(self, client: AsyncClient, h):
        assert (await client.delete("/api/notices/does-not-exist", headers=h["mod"])).status_code == 404

    async def test_deleted_notice_gone_from_list(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        nid = r.json()["id"]
        await client.delete(f"/api/notices/{nid}", headers=h["mod"])
        listing = await client.get("/api/notices", headers=h["student"])
        ids = [n["id"] for n in listing.json()]
        assert nid not in ids


class TestMarkRead:
    async def test_mark_read_succeeds(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        nid = r.json()["id"]
        r = await client.post(f"/api/notices/{nid}/read", headers=h["student"])
        assert r.status_code == 204

    async def test_mark_read_requires_auth(self, client: AsyncClient, h):
        r = await client.post("/api/notices", json=NOTICE_BODY, headers=h["mod"])
        nid = r.json()["id"]
        r = await client.post(f"/api/notices/{nid}/read")
        assert r.status_code == 401
