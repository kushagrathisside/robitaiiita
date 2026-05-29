"""Admin-only user management endpoints."""
import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, EmailStr
from sqlalchemy import select

from app.audit import log_action
from app.dependencies import DB, ActiveUser, require
from app.models.user import User, UserRole
from app.rbac import Permission
from app.schemas.user import UserOut, UserUpdate
from app.dependencies import hash_password

router = APIRouter(prefix="/api/admin", tags=["admin"])


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: UserRole = UserRole.student
    batch: str | None = None
    program: str | None = None
    research_group_id: str | None = None
    position_title: str | None = None


@router.get("/users", response_model=list[UserOut])
async def list_users(
    db: DB,
    _: Annotated[User, require(Permission.USER_MANAGE)],
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    role: Annotated[UserRole | None, Query()] = None,
    is_active: Annotated[bool | None, Query()] = None,
):
    q = select(User)
    if role:
        q = q.where(User.role == role)
    if is_active is not None:
        q = q.where(User.is_active == is_active)
    q = q.order_by(User.name).offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def create_user(
    body: UserCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.USER_MANAGE)],
):
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        id=str(uuid.uuid4()),
        name=body.name,
        email=body.email,
        hashed_password=hash_password(body.password),
        role=body.role,
        batch=body.batch,
        program=body.program,
        research_group_id=body.research_group_id,
        position_title=body.position_title,
        is_active=True,
    )
    db.add(user)
    await log_action(db, actor_id=current_user.id, actor_name=current_user.name,
                     action="admin.user_create", target_type="user", target_id=user.id,
                     detail={"email": body.email, "role": body.role.value})
    await db.commit()
    await db.refresh(user)
    return user


@router.patch("/users/{user_id}", response_model=UserOut)
async def update_user(
    user_id: str,
    body: UserUpdate,
    db: DB,
    current_user: Annotated[User, require(Permission.USER_MANAGE)],
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="User not found")

    updates = body.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(user, key, value)

    await log_action(db, actor_id=current_user.id, actor_name=current_user.name,
                     action="admin.user_update", target_type="user", target_id=user_id,
                     detail={"fields": list(updates.keys())})
    await db.commit()
    await db.refresh(user)
    return user


class ResetPasswordBody(BaseModel):
    new_password: str = "changeme123"


@router.post("/users/{user_id}/reset-password", status_code=status.HTTP_204_NO_CONTENT)
async def admin_reset_password(
    user_id: str,
    body: ResetPasswordBody,
    db: DB,
    current_user: Annotated[User, require(Permission.USER_MANAGE)],
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="User not found")
    user.hashed_password = hash_password(body.new_password)
    await log_action(db, actor_id=current_user.id, actor_name=current_user.name,
                     action="admin.password_reset", target_type="user", target_id=user_id, detail={})
    await db.commit()
