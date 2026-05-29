import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.dependencies import DB, ActiveUser
from app.models.achievement import Achievement
from app.rbac import assert_owner_or_elevated
from app.schemas.user import AchievementCreate, AchievementOut, AchievementUpdate

router = APIRouter(prefix="/api/achievements", tags=["achievements"])


@router.get("", response_model=list[AchievementOut])
async def list_achievements(
    db: DB,
    user_id: Annotated[str, Query()],
):
    result = await db.execute(
        select(Achievement)
        .where(Achievement.user_id == user_id)
        .order_by(Achievement.date.desc().nullslast())
    )
    return result.scalars().all()


@router.post("", response_model=AchievementOut, status_code=status.HTTP_201_CREATED)
async def create_achievement(body: AchievementCreate, db: DB, current_user: ActiveUser):
    ach = Achievement(id=str(uuid.uuid4()), user_id=current_user.id, **body.model_dump())
    db.add(ach)
    await db.commit()
    await db.refresh(ach)
    return ach


@router.patch("/{ach_id}", response_model=AchievementOut)
async def update_achievement(
    ach_id: str, body: AchievementUpdate, db: DB, current_user: ActiveUser
):
    result = await db.execute(select(Achievement).where(Achievement.id == ach_id))
    ach = result.scalar_one_or_none()
    if not ach:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Achievement not found")
    assert_owner_or_elevated(current_user, ach.user_id)
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(ach, key, value)
    await db.commit()
    await db.refresh(ach)
    return ach


@router.delete("/{ach_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_achievement(ach_id: str, db: DB, current_user: ActiveUser):
    result = await db.execute(select(Achievement).where(Achievement.id == ach_id))
    ach = result.scalar_one_or_none()
    if not ach:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Achievement not found")
    assert_owner_or_elevated(current_user, ach.user_id)
    await db.delete(ach)
    await db.commit()
