import uuid
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, UploadFile, File, Form, status
from sqlalchemy import select

from app.config import settings
from app.dependencies import DB, ActiveUser, require
from app.models.document import Document
from app.models.user import User
from app.rbac import Permission, assert_owner_or_elevated
from app.schemas.document import DocumentOut, DownloadInfo
from app.storage import storage, LocalStorage

router = APIRouter(prefix="/api/documents", tags=["documents"])


@router.get("", response_model=list[DocumentOut])
async def list_documents(
    db: DB,
    _: ActiveUser,
    doc_type: Annotated[str | None, Query()] = None,
    search: Annotated[str | None, Query()] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
):
    q = select(Document)
    if doc_type:
        q = q.where(Document.doc_type == doc_type)
    if search:
        q = q.where(Document.title.ilike(f"%{search}%"))
    q = q.order_by(Document.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    db: DB,
    current_user: Annotated[User, require(Permission.DOCUMENT_UPLOAD)],
    title: Annotated[str, Form(...)],
    doc_type: Annotated[str, Form()] = "Other",
    description: Annotated[str | None, Form()] = None,
    version: Annotated[str | None, Form()] = None,
    responsible_person: Annotated[str | None, Form()] = None,
    file: Annotated[UploadFile | None, File()] = None,
):
    file_path = None
    file_type = None
    file_size_bytes = None

    if file and file.filename:
        max_bytes = settings.max_upload_mb * 1024 * 1024
        content = await file.read()
        if len(content) > max_bytes:
            raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="File too large")
        doc_id = str(uuid.uuid4())
        ext = Path(file.filename).suffix
        key = f"documents/{doc_id}{ext}"
        await storage.put(key, content, file.content_type or "application/octet-stream")
        file_path = key
        file_type = ext.lstrip(".").lower() or "bin"
        file_size_bytes = len(content)
    else:
        doc_id = str(uuid.uuid4())

    doc = Document(
        id=doc_id,
        title=title,
        doc_type=doc_type,
        description=description,
        version=version,
        responsible_person=responsible_person,
        file_path=file_path,
        file_type=file_type,
        file_size_bytes=file_size_bytes,
        created_by_id=current_user.id,
        created_by_name=current_user.name,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    return doc


@router.get("/{doc_id}/download", response_model=DownloadInfo)
async def download_document(doc_id: str, db: DB, _: ActiveUser):
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Document not found")
    if not doc.file_path:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="No file attached to this document")

    filename = f"{doc.title}.{doc.file_type or 'bin'}"
    if isinstance(storage, LocalStorage):
        full = storage.full_path(doc.file_path)
        if not full.exists():
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="File not found on disk")
        return DownloadInfo(url=f"/api/files/{doc.file_path}", filename=filename, local=True)
    return DownloadInfo(url=storage.url(doc.file_path), filename=filename, local=False)


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    doc_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.DOCUMENT_DELETE)],
):
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Document not found")
    assert_owner_or_elevated(current_user, doc.created_by_id)
    if doc.file_path:
        await storage.delete(doc.file_path)
    await db.delete(doc)
    await db.commit()
