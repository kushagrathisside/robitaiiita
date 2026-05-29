from datetime import datetime
from sqlalchemy import String, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class Member(Base):
    """Research-group membership record. User details fetched via JOIN with users."""
    __tablename__ = "members"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(String(36), index=True)
    research_group_id: Mapped[str | None] = mapped_column(String(36), index=True)
    role_in_group: Mapped[str] = mapped_column(String(16), default="member")  # 'lead' | 'member'
    joined_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
