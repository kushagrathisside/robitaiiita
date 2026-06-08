"""Tests for /api/auth/* endpoints."""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio(loop_scope="session")


class TestLogin:
    async def test_login_success_student(self, client: AsyncClient):
        r = await client.post("/api/auth/login",
            data={"username": "student@t.com", "password": "pass"},
            headers={"Content-Type": "application/x-www-form-urlencoded"})
        assert r.status_code == 200
        body = r.json()
        assert "access_token" in body
        assert body["token_type"] == "bearer"

    async def test_login_success_admin(self, client: AsyncClient):
        r = await client.post("/api/auth/login",
            data={"username": "admin@t.com", "password": "pass"},
            headers={"Content-Type": "application/x-www-form-urlencoded"})
        assert r.status_code == 200

    async def test_login_wrong_password(self, client: AsyncClient):
        r = await client.post("/api/auth/login",
            data={"username": "student@t.com", "password": "wrongpassword"},
            headers={"Content-Type": "application/x-www-form-urlencoded"})
        assert r.status_code == 401

    async def test_login_nonexistent_user(self, client: AsyncClient):
        r = await client.post("/api/auth/login",
            data={"username": "nobody@nowhere.com", "password": "pass"},
            headers={"Content-Type": "application/x-www-form-urlencoded"})
        assert r.status_code == 401

    async def test_login_missing_fields(self, client: AsyncClient):
        r = await client.post("/api/auth/login",
            data={"username": "student@t.com"},
            headers={"Content-Type": "application/x-www-form-urlencoded"})
        assert r.status_code == 422


class TestMe:
    async def test_me_returns_current_user(self, client: AsyncClient, h):
        r = await client.get("/api/auth/me", headers=h["student"])
        assert r.status_code == 200
        body = r.json()
        assert body["email"] == "student@t.com"
        assert body["role"] == "Student"

    async def test_me_rg_lead(self, client: AsyncClient, h):
        r = await client.get("/api/auth/me", headers=h["rg_lead"])
        assert r.status_code == 200
        assert r.json()["role"] == "Research Group Lead"

    async def test_me_unauthenticated(self, client: AsyncClient):
        r = await client.get("/api/auth/me")
        assert r.status_code == 401

    async def test_me_invalid_token(self, client: AsyncClient):
        r = await client.get("/api/auth/me",
                             headers={"Authorization": "Bearer not.a.real.token"})
        assert r.status_code == 401

    async def test_login_then_me_roundtrip(self, client: AsyncClient):
        """Token from login should work for /me."""
        login = await client.post("/api/auth/login",
            data={"username": "rglead@t.com", "password": "pass"},
            headers={"Content-Type": "application/x-www-form-urlencoded"})
        token = login.json()["access_token"]
        me = await client.get("/api/auth/me",
                              headers={"Authorization": f"Bearer {token}"})
        assert me.status_code == 200
        assert me.json()["research_group_id"] == "tg-001"
