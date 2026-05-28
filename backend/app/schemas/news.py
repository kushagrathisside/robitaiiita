from datetime import datetime, date
from pydantic import BaseModel


class NewsOut(BaseModel):
    id: str
    title: str
    excerpt: str
    body: str
    author: str
    category: str
    published_date: date | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class NewsCreate(BaseModel):
    title: str
    excerpt: str
    body: str
    author: str = "IIIT-A Robotics Web Team"
    category: str
    published_date: date | None = None
