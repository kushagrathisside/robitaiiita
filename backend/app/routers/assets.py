import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.dependencies import DB, ActiveUser, require
from app.models.asset import Asset
from app.models.user import User
from app.rbac import Permission
from app.schemas.asset import AssetOut, AssetCreate, AssetUpdate

router = APIRouter(prefix="/api/assets", tags=["assets"])


@router.get("", response_model=list[AssetOut])
async def list_assets(
    db: DB,
    _: ActiveUser,
    category: Annotated[str | None, Query()] = None,
    condition: Annotated[str | None, Query()] = None,
    search: Annotated[str | None, Query()] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
):
    q = select(Asset)
    if category:
        q = q.where(Asset.category == category)
    if condition:
        q = q.where(Asset.condition == condition)
    if search:
        q = q.where(Asset.name.ilike(f"%{search}%"))
    q = q.order_by(Asset.name).offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("", response_model=AssetOut, status_code=status.HTTP_201_CREATED)
async def create_asset(
    body: AssetCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.ASSET_MANAGE)],
):
    asset = Asset(
        id=str(uuid.uuid4()),
        created_by_id=current_user.id,
        **body.model_dump(),
    )
    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    return asset


@router.get("/{asset_id}", response_model=AssetOut)
async def get_asset(asset_id: str, db: DB, _: ActiveUser):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Asset not found")
    return asset


@router.patch("/{asset_id}", response_model=AssetOut)
async def update_asset(
    asset_id: str,
    body: AssetUpdate,
    db: DB,
    current_user: Annotated[User, require(Permission.ASSET_MANAGE)],
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Asset not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(asset, key, value)
    await db.commit()
    await db.refresh(asset)
    return asset


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset(
    asset_id: str,
    db: DB,
    _: Annotated[User, require(Permission.ASSET_MANAGE)],
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Asset not found")
    await db.delete(asset)
    await db.commit()
