from datetime import datetime
from pydantic import BaseModel


class PageContentOut(BaseModel):
    slug: str
    title: str
    body: str
    section: str
    updated_by_id: str | None = None
    updated_at: datetime

    model_config = {"from_attributes": True}


class PageContentUpdate(BaseModel):
    title: str | None = None
    body: str | None = None
