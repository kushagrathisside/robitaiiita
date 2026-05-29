import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.dependencies import DB, ActiveUser, require
from app.models.notice import Notice
from app.models.notice_read import NoticeRead
from app.models.user import User
from app.rbac import Permission, assert_owner_or_elevated
from app.schemas.notice import NoticeOut, NoticeCreate

router = APIRouter(prefix="/api/notices", tags=["notices"])


@router.get("", response_model=list[NoticeOut])
async def list_notices(
    db: DB,
    current_user: Annotated[User, require(Permission.NOTICE_READ)],
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
):
    result = await db.execute(
        select(Notice)
        .order_by(Notice.pinned.desc(), Notice.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    notices = result.scalars().all()

    # Fetch read notice IDs for current user in a single query
    read_result = await db.execute(
        select(NoticeRead.notice_id).where(NoticeRead.user_id == current_user.id)
    )
    read_ids = {r for r in read_result.scalars().all()}

    out = []
    for n in notices:
        d = NoticeOut.model_validate(n)
        d.is_read = n.id in read_ids
        out.append(d)
    return out


@router.post("", response_model=NoticeOut, status_code=status.HTTP_201_CREATED)
async def create_notice(
    body: NoticeCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.NOTICE_CREATE)],
):
    notice = Notice(
        id=str(uuid.uuid4()),
        posted_by=current_user.name,
        posted_by_id=current_user.id,
        posted_by_role=current_user.role.value,
        **body.model_dump(),
    )
    db.add(notice)
    await db.commit()
    await db.refresh(notice)
    d = NoticeOut.model_validate(notice)
    d.is_read = False
    return d


@router.patch("/{notice_id}", response_model=NoticeOut)
async def update_notice(
    notice_id: str,
    body: NoticeCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.NOTICE_UPDATE)],
):
    result = await db.execute(select(Notice).where(Notice.id == notice_id))
    notice = result.scalar_one_or_none()
    if not notice:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Notice not found")
    assert_owner_or_elevated(current_user, notice.posted_by_id or "")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(notice, key, value)
    await db.commit()
    await db.refresh(notice)
    d = NoticeOut.model_validate(notice)
    d.is_read = False
    return d


@router.delete("/{notice_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notice(
    notice_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.NOTICE_DELETE)],
):
    result = await db.execute(select(Notice).where(Notice.id == notice_id))
    notice = result.scalar_one_or_none()
    if not notice:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Notice not found")
    await db.delete(notice)
    await db.commit()


@router.post("/{notice_id}/read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_read(notice_id: str, db: DB, current_user: ActiveUser):
    # Verify notice exists
    notice = await db.get(Notice, notice_id)
    if not notice:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Notice not found")

    existing = await db.get(NoticeRead, (notice_id, current_user.id))
    if not existing:
        db.add(NoticeRead(notice_id=notice_id, user_id=current_user.id))
        await db.commit()


@router.delete("/{notice_id}/read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_unread(notice_id: str, db: DB, current_user: ActiveUser):
    existing = await db.get(NoticeRead, (notice_id, current_user.id))
    if existing:
        await db.delete(existing)
        await db.commit()
