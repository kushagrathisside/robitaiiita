from datetime import datetime
from pydantic import BaseModel


class ResearchGroupOut(BaseModel):
    id: str
    name: str
    short_name: str
    domain: str
    description: str
    supervisor: str
    supervisor_id: str | None = None
    lead_id: str | None = None
    lead_name: str | None = None
    lead_batch: str | None = None
    member_count: int
    tags: list[str]
    status: str
    formed: str | None = None

    model_config = {"from_attributes": True}


class ResearchGroupCreate(BaseModel):
    id: str
    name: str
    short_name: str
    domain: str
    description: str
    supervisor: str
    lead_name: str | None = None
    lead_batch: str | None = None
    tags: list[str] = []
    formed: str | None = None
