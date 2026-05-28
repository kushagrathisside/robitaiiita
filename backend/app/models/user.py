import enum
from datetime import datetime
from sqlalchemy import String, DateTime, Enum, func, Boolean, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import ARRAY
from app.database import Base


class UserRole(str, enum.Enum):
    student = "Student"
    research_group_lead = "Research Group Lead"
    management_committee = "Management Committee"
    president = "President"
    moderator = "Moderator"
    admin = "Admin"


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    name: Mapped[str] = mapped_column(String(128))
    email: Mapped[str] = mapped_column(String(256), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(256))
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, values_callable=lambda obj: [e.value for e in obj]),
        default=UserRole.student,
    )
    batch: Mapped[str | None] = mapped_column(String(10))
    program: Mapped[str | None] = mapped_column(String(256))
    research_group_id: Mapped[str | None] = mapped_column(String(36), index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    joined_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # — Profile fields —
    bio: Mapped[str | None] = mapped_column(Text)
    avatar_path: Mapped[str | None] = mapped_column(String(512))
    skills: Mapped[list | None] = mapped_column(ARRAY(String), default=list)
    github_url: Mapped[str | None] = mapped_column(String(256))
    linkedin_url: Mapped[str | None] = mapped_column(String(256))
    portfolio_url: Mapped[str | None] = mapped_column(String(256))
    # Each item: {title, venue, year, url, authors}
    publications: Mapped[list | None] = mapped_column(JSON, default=list)
    # Each item: {title, date, description}
    achievements: Mapped[list | None] = mapped_column(JSON, default=list)
