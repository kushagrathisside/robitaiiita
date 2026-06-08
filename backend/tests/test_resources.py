"""Tests for /api/resources/* endpoints."""
import io
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio(loop_scope="session")


def _file(name="test.txt", content=b"hello world"):
    return ("file", (name, io.BytesIO(content), "text/plain"))


async def _upload(client, headers, title="Test Resource", resource_type="notes"):
    return await client.post(
        "/api/resources",
        data={"title": title, "resource_type": resource_type},
        files={_file()[0]: _file()[1]},
        headers=headers,
    )


class TestListResources:
    async def test_list_requires_auth(self, client: AsyncClient):
        r = await client.get("/api/resources")
        assert r.status_code == 401

    async def test_list_returns_resources(self, client: AsyncClient, h):
        await _upload(client, h["mod"])
        r = await client.get("/api/resources", headers=h["student"])
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    async def test_list_fields_present(self, client: AsyncClient, h):
        await _upload(client, h["mod"])
        r = await client.get("/api/resources", headers=h["student"])
        assert len(r.json()) > 0
        item = r.json()[0]
        for field in ("id", "title", "resource_type", "file_type", "file_size_bytes",
                      "uploaded_by_name", "created_at"):
            assert field in item, f"Missing field: {field}"

    async def test_list_filter_by_type(self, client: AsyncClient, h):
        await _upload(client, h["mod"], resource_type="notes")
        r = await client.get("/api/resources?resource_type=notes", headers=h["student"])
        assert r.status_code == 200
        for res in r.json():
            assert res["resource_type"] == "notes"


class TestUploadResource:
    async def test_rg_lead_can_upload(self, client: AsyncClient, h):
        r = await _upload(client, h["rg_lead"])
        assert r.status_code == 201
        assert r.json()["title"] == "Test Resource"

    async def test_mc_can_upload(self, client: AsyncClient, h):
        r = await _upload(client, h["mc"])
        assert r.status_code == 201

    async def test_mod_can_upload(self, client: AsyncClient, h):
        r = await _upload(client, h["mod"])
        assert r.status_code == 201

    async def test_pres_can_upload(self, client: AsyncClient, h):
        r = await _upload(client, h["pres"])
        assert r.status_code == 201

    async def test_admin_can_upload(self, client: AsyncClient, h):
        r = await _upload(client, h["admin"])
        assert r.status_code == 201

    async def test_student_cannot_upload(self, client: AsyncClient, h):
        r = await _upload(client, h["student"])
        assert r.status_code == 403

    async def test_upload_unauthenticated(self, client: AsyncClient):
        r = await client.post(
            "/api/resources",
            data={"title": "No Auth", "resource_type": "notes"},
            files={_file()[0]: _file()[1]},
        )
        assert r.status_code == 401

    async def test_upload_missing_title_rejected(self, client: AsyncClient, h):
        r = await client.post(
            "/api/resources",
            data={"resource_type": "notes"},
            files={_file()[0]: _file()[1]},
            headers=h["mod"],
        )
        assert r.status_code == 422

    async def test_uploaded_resource_in_list(self, client: AsyncClient, h):
        r = await _upload(client, h["mod"], title="Unique Upload Title Check")
        rid = r.json()["id"]
        listing = await client.get("/api/resources", headers=h["student"])
        ids = [res["id"] for res in listing.json()]
        assert rid in ids

    async def test_upload_stores_uploader_info(self, client: AsyncClient, h):
        r = await _upload(client, h["mod"])
        body = r.json()
        assert body["uploaded_by_name"] is not None
        assert body["uploaded_by_id"] == "tu-mod"


class TestDeleteResource:
    @pytest.fixture(autouse=True)
    async def _resource(self, client: AsyncClient, h):
        r = await _upload(client, h["mod"])
        assert r.status_code == 201
        self.resource_id = r.json()["id"]

    async def test_owner_can_delete_own(self, client: AsyncClient, h):
        r = await _upload(client, h["mod"])
        rid = r.json()["id"]
        assert (await client.delete(f"/api/resources/{rid}", headers=h["mod"])).status_code == 204

    async def test_moderator_can_delete_any(self, client: AsyncClient, h):
        # Upload as rg_lead, delete as mod
        r = await _upload(client, h["rg_lead"])
        rid = r.json()["id"]
        assert (await client.delete(f"/api/resources/{rid}", headers=h["mod"])).status_code == 204

    async def test_pres_can_delete_any(self, client: AsyncClient, h):
        r = await _upload(client, h["rg_lead"])
        rid = r.json()["id"]
        assert (await client.delete(f"/api/resources/{rid}", headers=h["pres"])).status_code == 204

    async def test_admin_can_delete_any(self, client: AsyncClient, h):
        r = await _upload(client, h["rg_lead"])
        rid = r.json()["id"]
        assert (await client.delete(f"/api/resources/{rid}", headers=h["admin"])).status_code == 204

    async def test_rg_lead_cannot_delete_others(self, client: AsyncClient, h):
        # Resource uploaded by mod, attempted delete by rg_lead
        assert (await client.delete(f"/api/resources/{self.resource_id}", headers=h["rg_lead"])).status_code == 403

    async def test_mc_cannot_delete_others(self, client: AsyncClient, h):
        assert (await client.delete(f"/api/resources/{self.resource_id}", headers=h["mc"])).status_code == 403

    async def test_student_cannot_delete(self, client: AsyncClient, h):
        assert (await client.delete(f"/api/resources/{self.resource_id}", headers=h["student"])).status_code == 403

    async def test_delete_nonexistent_404(self, client: AsyncClient, h):
        assert (await client.delete("/api/resources/no-such-id", headers=h["mod"])).status_code == 404

    async def test_delete_unauthenticated(self, client: AsyncClient):
        assert (await client.delete(f"/api/resources/{self.resource_id}")).status_code == 401

    async def test_deleted_resource_gone_from_list(self, client: AsyncClient, h):
        r = await _upload(client, h["mod"])
        rid = r.json()["id"]
        await client.delete(f"/api/resources/{rid}", headers=h["mod"])
        listing = await client.get("/api/resources", headers=h["student"])
        ids = [res["id"] for res in listing.json()]
        assert rid not in ids


class TestDownloadResource:
    async def test_download_requires_auth(self, client: AsyncClient, h):
        r = await _upload(client, h["mod"])
        rid = r.json()["id"]
        assert (await client.get(f"/api/resources/{rid}/download")).status_code == 401

    async def test_download_nonexistent_404(self, client: AsyncClient, h):
        assert (await client.get("/api/resources/no-such-id/download", headers=h["student"])).status_code == 404

    async def test_download_returns_file(self, client: AsyncClient, h):
        content = b"downloadable content"
        r = await client.post(
            "/api/resources",
            data={"title": "Download Test", "resource_type": "notes"},
            files={"file": ("download_test.txt", io.BytesIO(content), "text/plain")},
            headers=h["mod"],
        )
        rid = r.json()["id"]
        # /download returns DownloadInfo (a URL to fetch — local file route or
        # presigned S3 URL), not the raw bytes directly.
        info = await client.get(f"/api/resources/{rid}/download", headers=h["student"])
        assert info.status_code == 200
        body = info.json()
        assert body["local"] is True
        assert body["url"].startswith("/api/files/")

        dl = await client.get(body["url"], headers=h["student"])
        assert dl.status_code == 200
        assert dl.content == content
