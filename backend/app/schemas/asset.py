from datetime import date, datetime
from pydantic import BaseModel

ASSET_CATEGORIES = ["Robot", "Computer", "Component", "Sensor", "Tool", "Other"]
ASSET_CONDITIONS = ["Good", "Fair", "Needs Repair", "Retired"]


class AssetOut(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    name: str
    category: str
    description: str | None = None
    model_number: str | None = None
    serial_number: str | None = None
    location: str | None = None
    condition: str
    acquired_on: date | None = None
    assigned_to_id: str | None = None
    assigned_to_name: str | None = None
    notes: str | None = None
    created_by_id: str | None = None
    created_at: datetime
    updated_at: datetime


class AssetCreate(BaseModel):
    name: str
    category: str = "Other"
    description: str | None = None
    model_number: str | None = None
    serial_number: str | None = None
    location: str | None = None
    condition: str = "Good"
    acquired_on: date | None = None
    assigned_to_id: str | None = None
    assigned_to_name: str | None = None
    notes: str | None = None


class AssetUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    description: str | None = None
    model_number: str | None = None
    serial_number: str | None = None
    location: str | None = None
    condition: str | None = None
    acquired_on: date | None = None
    assigned_to_id: str | None = None
    assigned_to_name: str | None = None
    notes: str | None = None
