from datetime import datetime
from pydantic import BaseModel

DOCUMENT_TYPES = ["Constitution", "Policy", "SOP", "Minutes", "MOU", "Report", "Other"]


class DocumentOut(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    title: str
    doc_type: str
    description: str | None = None
    version: str | None = None
    responsible_person: str | None = None
    file_path: str | None = None
    file_type: str | None = None
    file_size_bytes: int | None = None
    created_by_id: str
    created_by_name: str
    created_at: datetime
    updated_at: datetime


class DownloadInfo(BaseModel):
    url: str
    filename: str
    local: bool
