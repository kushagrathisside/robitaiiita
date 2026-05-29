from datetime import datetime
from pydantic import BaseModel


class NoticeOut(BaseModel):
    id: str
    title: str
    body: str
    posted_by: str
    posted_by_role: str
    category: str
    pinned: bool
    created_at: datetime
    is_read: bool = False   # populated by router, not a DB column

    model_config = {"from_attributes": True}


class NoticeCreate(BaseModel):
    title: str
    body: str
    category: str
    pinned: bool = False
