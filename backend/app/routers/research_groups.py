from typing import Annotated

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select

from app.audit import log_action
from app.dependencies import DB, ActiveUser, require
from app.models.research_group import ResearchGroup
from app.models.user import User
from app.rbac import Permission, assert_group_scope
from app.schemas.research_group import ResearchGroupOut

router = APIRouter(prefix="/api/research-groups", tags=["research-groups"])


class ResearchGroupUpdate(BaseModel):
    description: str | None = None
    domain: str | None = None
    tags: list[str] | None = None
    supervisor: str | None = None
    status: str | None = None


@router.get("", response_model=list[ResearchGroupOut])
async def list_research_groups(db: DB):
    result = await db.execute(select(ResearchGroup).order_by(ResearchGroup.name))
    return result.scalars().all()


@router.get("/{group_id}", response_model=ResearchGroupOut)
async def get_research_group(group_id: str, db: DB):
    result = await db.execute(select(ResearchGroup).where(ResearchGroup.id == group_id))
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Research group not found")
    return group


@router.patch("/{group_id}", response_model=ResearchGroupOut)
async def update_research_group(
    group_id: str,
    body: ResearchGroupUpdate,
    db: DB,
    current_user: Annotated[User, require(Permission.GROUP_UPDATE)],
):
    result = await db.execute(select(ResearchGroup).where(ResearchGroup.id == group_id))
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Research group not found")

    assert_group_scope(current_user, group_id)

    updates = body.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(group, key, value)

    await log_action(
        db,
        actor_id=current_user.id, actor_name=current_user.name,
        action="research_group.update", target_type="research_group", target_id=group_id,
        detail={"fields": list(updates.keys())},
    )
    await db.commit()
    await db.refresh(group)
    return group
