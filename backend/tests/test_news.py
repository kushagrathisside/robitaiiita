"""Tests for /api/news/* endpoints."""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio(loop_scope="session")


NEWS_BODY = {
    "title": "Test Article",
    "excerpt": "A short excerpt.",
    "body": "Full article body text.",
    "author": "Test Author",
    "category": "Announcement",
}


class TestListNews:
    async def test_list_is_public(self, client: AsyncClient):
        r = await client.get("/api/news")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    async def test_list_authenticated_works(self, client: AsyncClient, h):
        r = await client.get("/api/news", headers=h["student"])
        assert r.status_code == 200

    async def test_list_fields_present(self, client: AsyncClient, h):
        await client.post("/api/news", json=NEWS_BODY, headers=h["mod"])
        r = await client.get("/api/news")
        assert len(r.json()) > 0
        item = r.json()[0]
        for field in ("id", "title", "excerpt", "body", "author", "category", "published_date"):
            assert field in item, f"Missing field: {field}"


class TestGetNewsArticle:
    async def test_get_existing_article(self, client: AsyncClient, h):
        create = await client.post("/api/news", json=NEWS_BODY, headers=h["mod"])
        article_id = create.json()["id"]
        r = await client.get(f"/api/news/{article_id}")
        assert r.status_code == 200
        assert r.json()["id"] == article_id

    async def test_get_nonexistent_404(self, client: AsyncClient):
        r = await client.get("/api/news/does-not-exist")
        assert r.status_code == 404

    async def test_get_public_no_auth(self, client: AsyncClient, h):
        create = await client.post("/api/news", json=NEWS_BODY, headers=h["mod"])
        article_id = create.json()["id"]
        r = await client.get(f"/api/news/{article_id}")
        assert r.status_code == 200


class TestCreateNews:
    async def test_mc_can_create(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["mc"])
        assert r.status_code == 201
        assert r.json()["title"] == NEWS_BODY["title"]

    async def test_mod_can_create(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["mod"])
        assert r.status_code == 201

    async def test_pres_can_create(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["pres"])
        assert r.status_code == 201

    async def test_admin_can_create(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["admin"])
        assert r.status_code == 201

    async def test_student_cannot_create(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["student"])
        assert r.status_code == 403

    async def test_rg_lead_cannot_create(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["rg_lead"])
        assert r.status_code == 403

    async def test_create_unauthenticated(self, client: AsyncClient):
        r = await client.post("/api/news", json=NEWS_BODY)
        assert r.status_code == 401

    async def test_create_missing_title_rejected(self, client: AsyncClient, h):
        r = await client.post("/api/news",
            json={"excerpt": "no title", "body": "body", "author": "X", "category": "Announcement"},
            headers=h["mod"])
        assert r.status_code == 422

    async def test_created_article_appears_in_list(self, client: AsyncClient, h):
        r = await client.post("/api/news",
            json={**NEWS_BODY, "title": "Unique Title For List Check"},
            headers=h["mod"])
        article_id = r.json()["id"]
        listing = await client.get("/api/news")
        ids = [a["id"] for a in listing.json()]
        assert article_id in ids


class TestUpdateNews:
    @pytest.fixture(autouse=True)
    async def _article(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["mod"])
        assert r.status_code == 201
        self.article_id = r.json()["id"]

    async def test_mod_can_update(self, client: AsyncClient, h):
        r = await client.patch(f"/api/news/{self.article_id}",
            json={**NEWS_BODY, "title": "Updated Title"},
            headers=h["mod"])
        assert r.status_code == 200
        assert r.json()["title"] == "Updated Title"

    async def test_pres_can_update(self, client: AsyncClient, h):
        r = await client.patch(f"/api/news/{self.article_id}",
            json={**NEWS_BODY, "title": "Pres Updated"},
            headers=h["pres"])
        assert r.status_code == 200

    async def test_mc_can_update(self, client: AsyncClient, h):
        r = await client.patch(f"/api/news/{self.article_id}",
            json={**NEWS_BODY, "title": "MC Updated"},
            headers=h["mc"])
        assert r.status_code == 200

    async def test_student_cannot_update(self, client: AsyncClient, h):
        r = await client.patch(f"/api/news/{self.article_id}",
            json=NEWS_BODY, headers=h["student"])
        assert r.status_code == 403

    async def test_rg_lead_cannot_update(self, client: AsyncClient, h):
        r = await client.patch(f"/api/news/{self.article_id}",
            json=NEWS_BODY, headers=h["rg_lead"])
        assert r.status_code == 403

    async def test_update_nonexistent_404(self, client: AsyncClient, h):
        r = await client.patch("/api/news/no-such-id",
            json=NEWS_BODY, headers=h["mod"])
        assert r.status_code == 404


class TestDeleteNews:
    async def test_mod_can_delete(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["admin"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/news/{nid}", headers=h["mod"])).status_code == 204

    async def test_pres_can_delete(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["admin"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/news/{nid}", headers=h["pres"])).status_code == 204

    async def test_admin_can_delete(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["admin"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/news/{nid}", headers=h["admin"])).status_code == 204

    async def test_mc_cannot_delete(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["admin"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/news/{nid}", headers=h["mc"])).status_code == 403

    async def test_student_cannot_delete(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["admin"])
        nid = r.json()["id"]
        assert (await client.delete(f"/api/news/{nid}", headers=h["student"])).status_code == 403

    async def test_delete_nonexistent_404(self, client: AsyncClient, h):
        assert (await client.delete("/api/news/no-such-id", headers=h["mod"])).status_code == 404

    async def test_deleted_article_gone_from_list(self, client: AsyncClient, h):
        r = await client.post("/api/news", json=NEWS_BODY, headers=h["mod"])
        nid = r.json()["id"]
        await client.delete(f"/api/news/{nid}", headers=h["mod"])
        listing = await client.get("/api/news")
        ids = [a["id"] for a in listing.json()]
        assert nid not in ids
