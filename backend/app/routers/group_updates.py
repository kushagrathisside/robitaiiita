import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.dependencies import DB, ActiveUser, require
from app.models.group_update import GroupUpdate
from app.models.user import User
from app.rbac import Permission, assert_group_scope
from app.schemas.group_update import GroupUpdateCreate, GroupUpdateOut

router = APIRouter(prefix="/api/group-updates", tags=["group-updates"])


@router.get("", response_model=list[GroupUpdateOut])
async def list_group_updates(
    db: DB,
    _: ActiveUser,
    research_group_id: Annotated[str, Query()],
):
    result = await db.execute(
        select(GroupUpdate)
        .where(GroupUpdate.research_group_id == research_group_id)
        .order_by(GroupUpdate.month.desc())
    )
    return result.scalars().all()


@router.post("", response_model=GroupUpdateOut, status_code=status.HTTP_201_CREATED)
async def submit_group_update(
    body: GroupUpdateCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.GROUP_UPDATE)],
):
    group_id = body.research_group_id or current_user.research_group_id
    if not group_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="No research group specified")
    assert_group_scope(current_user, group_id)

    update = GroupUpdate(
        id=str(uuid.uuid4()),
        research_group_id=group_id,
        submitted_by_id=current_user.id,
        month=body.month,
        summary=body.summary,
        projects_text=body.projects_text,
        developments=body.developments,
        goals=body.goals,
    )
    db.add(update)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail=f"An update for {body.month} already exists for this group",
        )
    await db.refresh(update)
    return update


@router.patch("/{update_id}", response_model=GroupUpdateOut)
async def edit_group_update(
    update_id: str,
    body: GroupUpdateCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.GROUP_UPDATE)],
):
    result = await db.execute(select(GroupUpdate).where(GroupUpdate.id == update_id))
    gu = result.scalar_one_or_none()
    if not gu:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Update not found")
    assert_group_scope(current_user, gu.research_group_id)
    for key, value in body.model_dump(exclude_unset=True, exclude={"research_group_id"}).items():
        setattr(gu, key, value)
    await db.commit()
    await db.refresh(gu)
    return gu
