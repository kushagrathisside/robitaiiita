from datetime import datetime
from pydantic import BaseModel


class EventCreate(BaseModel):
    title: str
    event_type: str = "Event"   # Event | Deadline | Workshop | Seminar
    event_date: datetime
    end_date: datetime | None = None
    description: str | None = None
    location: str | None = None


class EventUpdate(BaseModel):
    title: str | None = None
    event_type: str | None = None
    event_date: datetime | None = None
    end_date: datetime | None = None
    description: str | None = None
    location: str | None = None


class EventOut(BaseModel):
    id: str
    title: str
    event_type: str
    event_date: datetime
    end_date: datetime | None = None
    description: str | None = None
    location: str | None = None
    created_by_id: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
