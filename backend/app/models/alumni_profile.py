from sqlalchemy import String, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class AlumniProfile(Base):
    """Extended profile for Alumni users (1-to-1 with users)."""
    __tablename__ = "alumni_profiles"

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    graduation_year: Mapped[str | None] = mapped_column(String(10))
    current_position: Mapped[str | None] = mapped_column(String(256))
    company: Mapped[str | None] = mapped_column(String(256))
