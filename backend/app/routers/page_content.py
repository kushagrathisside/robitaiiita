from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.audit import log_action
from app.dependencies import DB, ActiveUser, require
from app.models.page_content import PageContent
from app.models.user import User
from app.rbac import Permission
from app.schemas.page_content import PageContentOut, PageContentUpdate

router = APIRouter(prefix="/api/page-content", tags=["page-content"])


@router.get("", response_model=list[PageContentOut])
async def list_page_content(
    db: DB,
    section: Annotated[str | None, Query()] = None,
):
    q = select(PageContent)
    if section:
        q = q.where(PageContent.section == section)
    result = await db.execute(q.order_by(PageContent.slug))
    return result.scalars().all()


@router.get("/{slug}", response_model=PageContentOut)
async def get_page_content(slug: str, db: DB):
    result = await db.execute(select(PageContent).where(PageContent.slug == slug))
    block = result.scalar_one_or_none()
    if not block:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Content block not found")
    return block


@router.patch("/{slug}", response_model=PageContentOut)
async def update_page_content(
    slug: str,
    body: PageContentUpdate,
    db: DB,
    current_user: Annotated[User, require(Permission.CONTENT_EDIT)],
):
    result = await db.execute(select(PageContent).where(PageContent.slug == slug))
    block = result.scalar_one_or_none()
    if not block:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Content block not found")
    updates = body.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(block, key, value)
    block.updated_by_id = current_user.id
    await log_action(db, actor_id=current_user.id, actor_name=current_user.name,
                     action="page_content.update", target_type="page_content", target_id=slug,
                     detail={"fields": list(updates.keys())})
    await db.commit()
    await db.refresh(block)
    return block
