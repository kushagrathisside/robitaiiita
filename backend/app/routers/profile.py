import uuid
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, HTTPException, UploadFile, File, status
from sqlalchemy import select, update

from app.audit import log_action
from app.dependencies import DB, ActiveUser, require
from app.models.achievement import Achievement
from app.models.alumni_profile import AlumniProfile
from app.models.faculty_profile import FacultyProfile
from app.models.member import Member
from app.models.publication import Publication
from app.models.user import User, UserRole
from app.rbac import Permission, assert_owner_or_elevated
from app.schemas.user import (
    AlumniProfileOut, AlumniProfileUpdate,
    FacultyProfileOut, FacultyProfileUpdate,
    ProfileUpdate, PublicProfileOut,
)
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


async def _build_profile_out(user: User, db) -> PublicProfileOut:
    """Assemble PublicProfileOut, fetching publications and achievements."""
    pubs = (await db.execute(
        select(Publication).where(Publication.user_id == user.id)
        .order_by(Publication.year.desc().nullslast())
    )).scalars().all()
    achievements = (await db.execute(
        select(Achievement).where(Achievement.user_id == user.id)
        .order_by(Achievement.date.desc().nullslast())
    )).scalars().all()

    data = PublicProfileOut.model_validate(user)
    data.publications = [p for p in pubs]
    data.achievements = [a for a in achievements]
    return data


async def _sync_member_name(db, user_id: str, name: str) -> None:
    """Keep the denormalized lead_name in research_groups in sync."""
    from app.models.research_group import ResearchGroup
    await db.execute(
        update(ResearchGroup)
        .where(ResearchGroup.lead_id == user_id)
        .values(lead_name=name)
    )


# ── Public profile ────────────────────────────────────────────────────────────

@router.get("/{user_id}", response_model=PublicProfileOut)
async def get_public_profile(user_id: str, db: DB):
    user = await _get_user_or_404(user_id, db)
    return await _build_profile_out(user, db)


# ── Own profile update ────────────────────────────────────────────────────────

@router.patch("/me", response_model=PublicProfileOut)
async def update_my_profile(body: ProfileUpdate, db: DB, current_user: ActiveUser):
    updates = body.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(current_user, key, value)
    if "name" in updates:
        await _sync_member_name(db, current_user.id, updates["name"])
    await db.commit()
    await db.refresh(current_user)
    return await _build_profile_out(current_user, db)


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
    if current_user.avatar_path:
        await storage.delete(current_user.avatar_path)
    ext = Path(file.filename or "avatar").suffix or ".jpg"
    key = f"avatars/{current_user.id}{ext}"
    await storage.put(key, content, file.content_type or "image/jpeg")
    current_user.avatar_path = key
    await db.commit()
    await db.refresh(current_user)
    return await _build_profile_out(current_user, db)


# ── Admin: edit any profile ───────────────────────────────────────────────────

@router.patch("/{user_id}", response_model=PublicProfileOut)
async def admin_edit_profile(
    user_id: str,
    body: ProfileUpdate,
    db: DB,
    current_user: Annotated[User, require(Permission.PROFILE_EDIT_ANY)],
):
    target = await _get_user_or_404(user_id, db)
    updates = body.model_dump(exclude_unset=True)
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
    return await _build_profile_out(target, db)


# ── Faculty extension profile ─────────────────────────────────────────────────

@router.get("/{user_id}/faculty", response_model=FacultyProfileOut)
async def get_faculty_profile(user_id: str, db: DB):
    result = await db.execute(select(FacultyProfile).where(FacultyProfile.user_id == user_id))
    fp = result.scalar_one_or_none()
    if not fp:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Faculty profile not found")
    return fp


@router.put("/me/faculty", response_model=FacultyProfileOut)
async def upsert_my_faculty_profile(body: FacultyProfileUpdate, db: DB, current_user: ActiveUser):
    if current_user.role not in (UserRole.faculty, UserRole.cir_head):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Only Faculty and CIR Head users have a faculty profile")
    result = await db.execute(select(FacultyProfile).where(FacultyProfile.user_id == current_user.id))
    fp = result.scalar_one_or_none()
    if fp is None:
        fp = FacultyProfile(user_id=current_user.id)
        db.add(fp)
    updates = body.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(fp, key, value)
    await db.commit()
    await db.refresh(fp)
    return fp


# ── Alumni extension profile ──────────────────────────────────────────────────

@router.get("/{user_id}/alumni", response_model=AlumniProfileOut)
async def get_alumni_profile(user_id: str, db: DB):
    result = await db.execute(select(AlumniProfile).where(AlumniProfile.user_id == user_id))
    ap = result.scalar_one_or_none()
    if not ap:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Alumni profile not found")
    return ap


@router.put("/me/alumni", response_model=AlumniProfileOut)
async def upsert_my_alumni_profile(body: AlumniProfileUpdate, db: DB, current_user: ActiveUser):
    if current_user.role != UserRole.alumni:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Only Alumni users have an alumni profile")
    result = await db.execute(select(AlumniProfile).where(AlumniProfile.user_id == current_user.id))
    ap = result.scalar_one_or_none()
    if ap is None:
        ap = AlumniProfile(user_id=current_user.id)
        db.add(ap)
    updates = body.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(ap, key, value)
    await db.commit()
    await db.refresh(ap)
    return ap
