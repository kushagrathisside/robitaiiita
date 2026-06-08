"""Tests for /api/members/* endpoints."""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio(loop_scope="session")


class TestListMembers:
    async def test_list_is_public(self, client: AsyncClient):
        r = await client.get("/api/members")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    async def test_list_filter_by_group(self, client: AsyncClient):
        r = await client.get("/api/members?research_group_id=tg-001")
        assert r.status_code == 200
        for member in r.json():
            assert member["research_group_id"] == "tg-001"

    async def test_list_returns_seed_members(self, client: AsyncClient):
        r = await client.get("/api/members?research_group_id=tg-001")
        ids = [m["user_id"] for m in r.json()]
        assert "tu-student" in ids
        assert "tu-rglead" in ids

    async def test_list_fields_present(self, client: AsyncClient):
        r = await client.get("/api/members?research_group_id=tg-001")
        assert len(r.json()) > 0
        item = r.json()[0]
        for field in ("id", "user_id", "name", "email", "role_in_group", "research_group_id"):
            assert field in item, f"Missing field: {field}"


class TestInviteMember:
    async def test_rg_lead_invite_own_group(self, client: AsyncClient, h):
        # tu-target is not in tg-001 initially
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-001"},
            headers=h["rg_lead"])
        assert r.status_code in (201, 409)

    async def test_rg_lead_cross_group_blocked(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-002"},
            headers=h["rg_lead"])
        assert r.status_code == 403

    async def test_president_invite_any_group(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-002"},
            headers=h["pres"])
        assert r.status_code in (201, 409)

    async def test_admin_invite_any_group(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-001"},
            headers=h["admin"])
        assert r.status_code in (201, 409)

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

    async def test_invite_nonexistent_email_404(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "nobody@nowhere.com", "research_group_id": "tg-001"},
            headers=h["rg_lead"])
        assert r.status_code == 404

    async def test_invite_unauthenticated(self, client: AsyncClient):
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-001"})
        assert r.status_code == 401

    async def test_invite_bad_email_rejected(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "not-an-email", "research_group_id": "tg-001"},
            headers=h["rg_lead"])
        assert r.status_code == 422

    async def test_duplicate_invite_409(self, client: AsyncClient, h):
        # tu-student is already in tg-001 from seed
        r = await client.post("/api/members/invite",
            json={"email": "student@t.com", "research_group_id": "tg-001"},
            headers=h["rg_lead"])
        assert r.status_code == 409

    async def test_invite_response_has_expected_fields(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "rglead2@t.com", "research_group_id": "tg-001"},
            headers=h["admin"])
        if r.status_code == 201:
            body = r.json()
            for field in ("id", "user_id", "name", "email", "role_in_group", "research_group_id"):
                assert field in body, f"Missing field: {field}"


class TestRemoveMember:
    @pytest.fixture(autouse=True)
    async def _member(self, client: AsyncClient, h):
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-001"},
            headers=h["admin"])
        # 201 or 409 if already exists; get the member id either way
        if r.status_code == 201:
            self.member_id = r.json()["id"]
        else:
            listing = await client.get("/api/members?research_group_id=tg-001")
            for m in listing.json():
                if m["email"] == "target@t.com":
                    self.member_id = m["id"]
                    break

    async def test_admin_can_remove(self, client: AsyncClient, h):
        # Re-invite in case a previous test already removed
        r = await client.post("/api/members/invite",
            json={"email": "target@t.com", "research_group_id": "tg-001"},
            headers=h["admin"])
        if r.status_code == 201:
            mid = r.json()["id"]
        else:
            listing = await client.get("/api/members?research_group_id=tg-001")
            mid = next(m["id"] for m in listing.json() if m["email"] == "target@t.com")
        assert (await client.delete(f"/api/members/{mid}", headers=h["admin"])).status_code == 204

    async def test_student_cannot_remove(self, client: AsyncClient, h):
        assert (await client.delete(f"/api/members/{self.member_id}", headers=h["student"])).status_code == 403

    async def test_mc_cannot_remove(self, client: AsyncClient, h):
        assert (await client.delete(f"/api/members/{self.member_id}", headers=h["mc"])).status_code == 403

    async def test_rg_lead_can_remove_own_group(self, client: AsyncClient, h):
        # rg_lead (tu-rglead, tg-001) may remove members within their own group
        assert (await client.delete(f"/api/members/{self.member_id}", headers=h["rg_lead"])).status_code == 204

    async def test_rg_lead_cannot_remove_other_group(self, client: AsyncClient, h):
        # rg_lead2 (tu-rglead2) belongs to tg-002 — cannot remove a tg-001 member
        assert (await client.delete(f"/api/members/{self.member_id}", headers=h["rg_lead2"])).status_code == 403

    async def test_remove_nonexistent_404(self, client: AsyncClient, h):
        assert (await client.delete("/api/members/no-such-id", headers=h["admin"])).status_code == 404

    async def test_remove_unauthenticated(self, client: AsyncClient):
        assert (await client.delete(f"/api/members/{self.member_id}")).status_code == 401


class TestGetMe:
    async def test_me_returns_user(self, client: AsyncClient, h):
        r = await client.get("/api/members/me", headers=h["student"])
        assert r.status_code == 200
        assert r.json()["email"] == "student@t.com"

    async def test_me_requires_auth(self, client: AsyncClient):
        r = await client.get("/api/members/me")
        assert r.status_code == 401
