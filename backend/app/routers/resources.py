import uuid
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select

from app.config import settings
from app.dependencies import DB, ActiveUser, require
from app.models.resource import Resource
from app.models.user import User
from app.rbac import Permission, assert_owner_or_elevated
from app.schemas.resource import ResourceOut
from app.storage import storage, LocalStorage

router = APIRouter(prefix="/api/resources", tags=["resources"])


@router.get("", response_model=list[ResourceOut])
async def list_resources(
    db: DB,
    _: ActiveUser,
    resource_type: Annotated[str | None, Query()] = None,
    semester: Annotated[str | None, Query()] = None,
    research_group_id: Annotated[str | None, Query()] = None,
    uploaded_by_id: Annotated[str | None, Query()] = None,
    search: Annotated[str | None, Query()] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
):
    q = select(Resource)
    if resource_type:
        q = q.where(Resource.resource_type == resource_type)
    if semester:
        q = q.where(Resource.semester == semester)
    if research_group_id:
        q = q.where(Resource.research_group_id == research_group_id)
    if uploaded_by_id:
        q = q.where(Resource.uploaded_by_id == uploaded_by_id)
    if search:
        q = q.where(Resource.title.ilike(f"%{search}%"))
    q = q.order_by(Resource.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("", response_model=ResourceOut, status_code=status.HTTP_201_CREATED)
async def upload_resource(
    db: DB,
    current_user: Annotated[User, require(Permission.RESOURCE_UPLOAD)],
    file: Annotated[UploadFile, File(...)],
    title: Annotated[str, Form(...)],
    resource_type: Annotated[str, Form()] = "other",
    description: Annotated[str | None, Form()] = None,
    semester: Annotated[str | None, Form()] = None,
    year: Annotated[str | None, Form()] = None,
    research_group_id: Annotated[str | None, Form()] = None,
):
    max_bytes = settings.max_upload_mb * 1024 * 1024
    content = await file.read()
    if len(content) > max_bytes:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="File too large")

    resource_id = str(uuid.uuid4())
    ext = Path(file.filename or "file").suffix
    key = f"resources/{resource_id}{ext}"
    await storage.put(key, content, file.content_type or "application/octet-stream")

    resource = Resource(
        id=resource_id,
        title=title,
        description=description,
        resource_type=resource_type,
        file_type=ext.lstrip(".").lower() or "bin",
        file_path=key,
        file_size_bytes=len(content),
        semester=semester,
        year=year,
        uploaded_by_id=current_user.id,
        uploaded_by_name=current_user.name,
        research_group_id=research_group_id,
    )
    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


class DownloadInfo(BaseModel):
    url: str
    filename: str
    local: bool


@router.get("/{resource_id}/download", response_model=DownloadInfo)
async def download_resource(resource_id: str, db: DB, _: ActiveUser):
    result = await db.execute(select(Resource).where(Resource.id == resource_id))
    resource = result.scalar_one_or_none()
    if not resource:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Resource not found")

    filename = f"{resource.title}.{resource.file_type}"
    if isinstance(storage, LocalStorage):
        full = storage.full_path(resource.file_path)
        if not full.exists():
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="File not found on disk")
        return DownloadInfo(url=f"/api/files/{resource.file_path}", filename=filename, local=True)
    else:
        return DownloadInfo(url=storage.url(resource.file_path), filename=filename, local=False)


@router.delete("/{resource_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resource(
    resource_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.RESOURCE_DELETE)],
):
    result = await db.execute(select(Resource).where(Resource.id == resource_id))
    resource = result.scalar_one_or_none()
    if not resource:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Resource not found")
    assert_owner_or_elevated(current_user, resource.uploaded_by_id or "")
    await storage.delete(resource.file_path)
    await db.delete(resource)
    await db.commit()
