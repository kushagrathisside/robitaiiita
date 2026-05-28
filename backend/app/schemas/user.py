from datetime import datetime
from pydantic import BaseModel, EmailStr, HttpUrl, field_validator
from app.models.user import UserRole


class PublicationItem(BaseModel):
    title: str
    venue: str | None = None
    year: str | None = None
    url: str | None = None
    authors: str | None = None


class AchievementItem(BaseModel):
    title: str
    date: str | None = None
    description: str | None = None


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

    model_config = {"from_attributes": True}


class ProfileUpdate(BaseModel):
    name: str | None = None
    bio: str | None = None
    skills: list[str] | None = None
    github_url: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    publications: list[PublicationItem] | None = None
    achievements: list[AchievementItem] | None = None

    @field_validator("bio")
    @classmethod
    def bio_max(cls, v):
        if v and len(v) > 600:
            raise ValueError("Bio must be 600 characters or fewer")
        return v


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
    publications: list[dict] = []
    achievements: list[dict] = []

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    name: str | None = None
    batch: str | None = None
    program: str | None = None
