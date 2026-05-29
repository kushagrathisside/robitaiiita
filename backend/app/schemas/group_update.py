from datetime import datetime
from pydantic import BaseModel, field_validator
import re


class GroupUpdateCreate(BaseModel):
    month: str                 # 'YYYY-MM'
    summary: str
    projects_text: str | None = None
    developments: str | None = None
    goals: str | None = None
    research_group_id: str | None = None   # elevated roles only

    @field_validator("month")
    @classmethod
    def validate_month(cls, v: str) -> str:
        if not re.fullmatch(r"\d{4}-(?:0[1-9]|1[0-2])", v):
            raise ValueError("month must be in YYYY-MM format")
        return v


class GroupUpdateOut(BaseModel):
    id: str
    research_group_id: str
    submitted_by_id: str | None = None
    month: str
    summary: str
    projects_text: str | None = None
    developments: str | None = None
    goals: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
