from sqlalchemy import String, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class FacultyProfile(Base):
    """Extended profile for Faculty users (1-to-1 with users)."""
    __tablename__ = "faculty_profiles"

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    department: Mapped[str | None] = mapped_column(String(256))
    designation: Mapped[str | None] = mapped_column(String(128))
    office: Mapped[str | None] = mapped_column(String(128))
    research_interests: Mapped[str | None] = mapped_column(Text)
    joining_year: Mapped[str | None] = mapped_column(String(10))
