from datetime import datetime
from pydantic import BaseModel


class ProjectCreate(BaseModel):
    name: str
    description: str | None = None
    status: str = "active"
    research_group_id: str | None = None  # overrides user's group when elevated


class ProjectUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    status: str | None = None  # active | paused | completed


class ProjectOut(BaseModel):
    id: str
    research_group_id: str
    name: str
    description: str | None = None
    status: str
    created_by_id: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
