from datetime import datetime
from sqlalchemy import String, Text, DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class GroupUpdate(Base):
    __tablename__ = "group_updates"
    __table_args__ = (
        UniqueConstraint("research_group_id", "month", name="uq_group_updates_group_month"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    research_group_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("research_groups.id", ondelete="CASCADE"), index=True
    )
    submitted_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    month: Mapped[str] = mapped_column(String(7))  # 'YYYY-MM'
    summary: Mapped[str] = mapped_column(Text)
    projects_text: Mapped[str | None] = mapped_column(Text)
    developments: Mapped[str | None] = mapped_column(Text)
    goals: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
