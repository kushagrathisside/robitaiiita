"""Tests for /api/profile/* endpoints."""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio(loop_scope="session")


class TestPublicProfile:
    async def test_get_existing_profile_no_auth(self, client: AsyncClient):
        r = await client.get("/api/profile/tu-student")
        assert r.status_code == 200
        body = r.json()
        assert body["id"] == "tu-student"
        assert body["role"] == "Student"
        # Email is NOT in PublicProfileOut — private field
        assert "hashed_password" not in body

    async def test_get_rg_lead_profile(self, client: AsyncClient):
        r = await client.get("/api/profile/tu-rglead")
        assert r.status_code == 200
        assert r.json()["research_group_id"] == "tg-001"

    async def test_get_nonexistent_profile_404(self, client: AsyncClient):
        r = await client.get("/api/profile/does-not-exist")
        assert r.status_code == 404

    async def test_profile_has_expected_fields(self, client: AsyncClient):
        r = await client.get("/api/profile/tu-rglead")
        body = r.json()
        for field in ("id", "name", "role", "bio", "skills", "publications", "achievements"):
            assert field in body, f"Missing field: {field}"


class TestUpdateOwnProfile:
    async def test_patch_bio(self, client: AsyncClient, h):
        r = await client.patch("/api/profile/me",
            json={"bio": "I study human-robot interaction."},
            headers=h["rg_lead"])
        assert r.status_code == 200
        assert r.json()["bio"] == "I study human-robot interaction."

    async def test_patch_skills(self, client: AsyncClient, h):
        r = await client.patch("/api/profile/me",
            json={"skills": ["Python", "ROS2", "PyTorch"]},
            headers=h["student"])
        assert r.status_code == 200
        assert "Python" in r.json()["skills"]

    async def test_patch_social_links(self, client: AsyncClient, h):
        r = await client.patch("/api/profile/me",
            json={"github_url": "https://github.com/testuser",
                  "linkedin_url": "https://linkedin.com/in/testuser"},
            headers=h["mc"])
        assert r.status_code == 200
        body = r.json()
        assert body["github_url"] == "https://github.com/testuser"
        assert body["linkedin_url"] == "https://linkedin.com/in/testuser"

    async def test_patch_publications(self, client: AsyncClient, h):
        # Publications live in their own table/router (not on the profile PATCH body).
        pub = {"title": "Gesture Recognition via CNNs",
               "venue": "IROS 2024", "year": 2024,
               "authors": "Test Author", "url": "https://doi.org/10.test"}
        created = await client.post("/api/publications", json=pub, headers=h["rg_lead"])
        assert created.status_code == 201

        r = await client.get("/api/profile/tu-rglead")
        assert r.status_code == 200
        pubs = r.json()["publications"]
        assert len(pubs) == 1
        assert pubs[0]["venue"] == "IROS 2024"

    async def test_patch_achievements(self, client: AsyncClient, h):
        # Achievements live in their own table/router (not on the profile PATCH body).
        ach = {"title": "Best Paper Award", "date": "2024-03-15",
               "description": "Awarded at ICRA 2024"}
        created = await client.post("/api/achievements", json=ach, headers=h["pres"])
        assert created.status_code == 201

        r = await client.get("/api/profile/tu-pres")
        assert r.status_code == 200
        achs = r.json()["achievements"]
        assert achs[0]["title"] == "Best Paper Award"

    async def test_patch_bio_too_long_rejected(self, client: AsyncClient, h):
        r = await client.patch("/api/profile/me",
            json={"bio": "x" * 601}, headers=h["student"])
        assert r.status_code == 422

    async def test_patch_partial_update_preserves_other_fields(self, client: AsyncClient, h):
        """Updating only skills should not wipe bio set earlier."""
        await client.patch("/api/profile/me",
            json={"bio": "Preserve me."}, headers=h["mod"])
        await client.patch("/api/profile/me",
            json={"skills": ["OpenCV"]}, headers=h["mod"])
        r = await client.get("/api/profile/tu-mod")
        body = r.json()
        assert body["bio"] == "Preserve me."
        assert "OpenCV" in body["skills"]

    async def test_patch_own_profile_requires_auth(self, client: AsyncClient):
        r = await client.patch("/api/profile/me", json={"bio": "no auth"})
        assert r.status_code == 401


class TestAdminEditAnyProfile:
    async def test_admin_can_edit_another_user(self, client: AsyncClient, h):
        r = await client.patch("/api/profile/tu-target",
            json={"bio": "Set by admin"},
            headers=h["admin"])
        assert r.status_code == 200
        assert r.json()["bio"] == "Set by admin"

    async def test_non_admin_cannot_edit_others(self, client: AsyncClient, h):
        # cir_head (alias "pres") also holds PROFILE_EDIT_ANY — excluded here,
        # see test_cir_head_can_edit_others below.
        for role in ("student", "rg_lead", "mc", "mod"):
            r = await client.patch("/api/profile/tu-target",
                json={"bio": "Unauthorized"}, headers=h[role])
            assert r.status_code == 403, f"{role} should be 403"

    async def test_cir_head_can_edit_others(self, client: AsyncClient, h):
        r = await client.patch("/api/profile/tu-target",
            json={"bio": "Set by CIR Head"}, headers=h["pres"])
        assert r.status_code == 200
        assert r.json()["bio"] == "Set by CIR Head"
