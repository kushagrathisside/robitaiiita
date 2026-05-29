from datetime import datetime
from datetime import date as _date   # alias avoids Python 3.12 shadowing when field name == type name
from pydantic import BaseModel, EmailStr
from app.models.user import UserRole


# ── Publication ───────────────────────────────────────────────────────────────

class PublicationCreate(BaseModel):
    title: str
    venue: str | None = None
    year: int | None = None
    url: str | None = None
    authors: str | None = None


class PublicationUpdate(BaseModel):
    title: str | None = None
    venue: str | None = None
    year: int | None = None
    url: str | None = None
    authors: str | None = None


class PublicationOut(BaseModel):
    id: str
    user_id: str
    title: str
    venue: str | None = None
    year: int | None = None
    url: str | None = None
    authors: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Achievement ───────────────────────────────────────────────────────────────

class AchievementCreate(BaseModel):
    title: str
    date: _date | None = None
    description: str | None = None


class AchievementUpdate(BaseModel):
    title: str | None = None
    date: _date | None = None
    description: str | None = None


class AchievementOut(BaseModel):
    id: str
    user_id: str
    title: str
    date: _date | None = None
    description: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ── User ──────────────────────────────────────────────────────────────────────

class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: UserRole
    batch: str | None = None
    program: str | None = None
    research_group_id: str | None = None
    is_active: bool
    joined_date: datetime
    # Exposed so the frontend knows whether to show password-change controls.
    # 'local' = Robita password | 'erp' = IIITA ERP (future) | 'sso' = future
    auth_provider: str = "local"
    position_title: str | None = None

    model_config = {"from_attributes": True}


class ProfileUpdate(BaseModel):
    name: str | None = None
    bio: str | None = None
    skills: list[str] | None = None
    github_url: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None

    def model_post_init(self, __context):
        if self.bio and len(self.bio) > 600:
            raise ValueError("Bio must be 600 characters or fewer")


class PublicProfileOut(BaseModel):
    id: str
    name: str
    role: UserRole
    batch: str | None = None
    program: str | None = None
    research_group_id: str | None = None
    joined_date: datetime
    bio: str | None = None
    avatar_path: str | None = None
    skills: list[str] = []
    github_url: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    position_title: str | None = None
    # Populated by router via separate queries
    publications: list[PublicationOut] = []
    achievements: list[AchievementOut] = []

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    name: str | None = None
    batch: str | None = None
    program: str | None = None
    role: UserRole | None = None
    is_active: bool | None = None
    research_group_id: str | None = None
    position_title: str | None = None


# ── Faculty / Alumni extensions ───────────────────────────────────────────────

class FacultyProfileOut(BaseModel):
    user_id: str
    department: str | None = None
    designation: str | None = None
    office: str | None = None
    research_interests: str | None = None
    joining_year: str | None = None

    model_config = {"from_attributes": True}


class FacultyProfileUpdate(BaseModel):
    department: str | None = None
    designation: str | None = None
    office: str | None = None
    research_interests: str | None = None
    joining_year: str | None = None


class AlumniProfileOut(BaseModel):
    user_id: str
    graduation_year: str | None = None
    current_position: str | None = None
    company: str | None = None

    model_config = {"from_attributes": True}


class AlumniProfileUpdate(BaseModel):
    graduation_year: str | None = None
    current_position: str | None = None
    company: str | None = None
