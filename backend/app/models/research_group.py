from datetime import datetime
from sqlalchemy import String, Text, DateTime, func, Integer, ARRAY
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import ARRAY as PgArray
from app.database import Base


class ResearchGroup(Base):
    __tablename__ = "research_groups"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    name: Mapped[str] = mapped_column(String(128), unique=True)
    short_name: Mapped[str] = mapped_column(String(16))
    domain: Mapped[str] = mapped_column(String(128))
    description: Mapped[str] = mapped_column(Text)
    supervisor: Mapped[str] = mapped_column(String(128))
    supervisor_id: Mapped[str | None] = mapped_column(String(36))   # FK to users.id (no DB constraint)
    lead_id: Mapped[str | None] = mapped_column(String(36))
    lead_name: Mapped[str | None] = mapped_column(String(128))
    lead_batch: Mapped[str | None] = mapped_column(String(10))
    member_count: Mapped[int] = mapped_column(Integer, default=0)
    tags: Mapped[list[str]] = mapped_column(PgArray(String), default=list)
    status: Mapped[str] = mapped_column(String(32), default="active")
    formed: Mapped[str | None] = mapped_column(String(10))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
