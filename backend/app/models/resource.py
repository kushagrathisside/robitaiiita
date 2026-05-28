from datetime import datetime
from sqlalchemy import String, Text, DateTime, func, Integer
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class Resource(Base):
    __tablename__ = "resources"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    title: Mapped[str] = mapped_column(String(256))
    description: Mapped[str | None] = mapped_column(Text)
    resource_type: Mapped[str] = mapped_column(String(32))   # notes | timetable | thesis | ...
    file_type: Mapped[str] = mapped_column(String(16))        # pdf | zip | pptx | ...
    file_path: Mapped[str] = mapped_column(String(512))       # path on disk / object key
    file_size_bytes: Mapped[int | None] = mapped_column(Integer)
    semester: Mapped[str | None] = mapped_column(String(10))
    year: Mapped[str | None] = mapped_column(String(10))
    uploaded_by_id: Mapped[str] = mapped_column(String(36), index=True)
    uploaded_by_name: Mapped[str] = mapped_column(String(128))
    research_group_id: Mapped[str | None] = mapped_column(String(36), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
