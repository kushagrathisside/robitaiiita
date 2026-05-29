from datetime import datetime
from pydantic import BaseModel


class ResourceOut(BaseModel):
    id: str
    title: str
    description: str | None = None
    resource_type: str
    file_type: str
    file_size_bytes: int | None = None
    semester: str | None = None
    year: str | None = None
    uploaded_by_id: str
    uploaded_by_name: str
    research_group_id: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ResourceUpload(BaseModel):
    title: str
    description: str | None = None
    resource_type: str = "other"
    semester: str | None = None
    year: str | None = None
    research_group_id: str | None = None
