import uuid
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, HTTPException, UploadFile, File, status
from sqlalchemy import select, update

from app.audit import log_action
from app.dependencies import DB, ActiveUser, require
from app.models.member import Member
from app.models.user import User
from app.rbac import Permission, assert_owner_or_elevated
from app.schemas.user import PublicProfileOut, ProfileUpdate
from app.storage import storage

router = APIRouter(prefix="/api/profile", tags=["profile"])

AVATAR_MIMETYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
AVATAR_MAX_BYTES = 5 * 1024 * 1024  # 5 MB


async def _get_user_or_404(user_id: str, db) -> User:
    result = await db.execute(select(User).where(User.id == user_id, User.is_active == True))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


async def _sync_member_name(db, user_id: str, name: str) -> None:
    """Keep the denormalized members.name in sync when a user updates their own name."""
    await db.execute(
        update(Member).where(Member.user_id == user_id).values(name=name)
    )


@router.get("/{user_id}", response_model=PublicProfileOut)
async def get_public_profile(user_id: str, db: DB):
    return await _get_user_or_404(user_id, db)


@router.patch("/me", response_model=PublicProfileOut)
async def update_my_profile(body: ProfileUpdate, db: DB, current_user: ActiveUser):
    updates = body.model_dump(exclude_unset=True)
    if "publications" in updates and updates["publications"] is not None:
        updates["publications"] = [
            p.model_dump() if hasattr(p, "model_dump") else p for p in updates["publications"]
        ]
    if "achievements" in updates and updates["achievements"] is not None:
        updates["achievements"] = [
            a.model_dump() if hasattr(a, "model_dump") else a for a in updates["achievements"]
        ]
    for key, value in updates.items():
        setattr(current_user, key, value)
    # Sync name into members table if name was updated
    if "name" in updates:
        await _sync_member_name(db, current_user.id, updates["name"])
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.post("/me/avatar", response_model=PublicProfileOut)
async def upload_avatar(
    db: DB,
    current_user: ActiveUser,
    file: Annotated[UploadFile, File(...)],
):
    if file.content_type not in AVATAR_MIMETYPES:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                            detail="Avatar must be JPEG, PNG, WebP, or GIF")
    content = await file.read()
    if len(content) > AVATAR_MAX_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            detail="Avatar must be under 5 MB")

    # Remove old avatar
    if current_user.avatar_path:
        await storage.delete(current_user.avatar_path)

    ext = Path(file.filename or "avatar").suffix or ".jpg"
    key = f"avatars/{current_user.id}{ext}"
    await storage.put(key, content, file.content_type or "image/jpeg")

    current_user.avatar_path = key
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.patch("/{user_id}", response_model=PublicProfileOut)
async def admin_edit_profile(
    user_id: str,
    body: ProfileUpdate,
    db: DB,
    current_user: Annotated[User, require(Permission.PROFILE_EDIT_ANY)],
):
    target = await _get_user_or_404(user_id, db)
    updates = body.model_dump(exclude_unset=True)
    if "publications" in updates and updates["publications"] is not None:
        updates["publications"] = [
            p.model_dump() if hasattr(p, "model_dump") else p for p in updates["publications"]
        ]
    if "achievements" in updates and updates["achievements"] is not None:
        updates["achievements"] = [
            a.model_dump() if hasattr(a, "model_dump") else a for a in updates["achievements"]
        ]
    for key, value in updates.items():
        setattr(target, key, value)
    if "name" in updates:
        await _sync_member_name(db, user_id, updates["name"])
    await log_action(
        db,
        actor_id=current_user.id, actor_name=current_user.name,
        action="profile.admin_edit", target_type="user", target_id=user_id,
        detail={"fields": list(updates.keys())},
    )
    await db.commit()
    await db.refresh(target)
    return target
