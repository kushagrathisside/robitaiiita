import uuid
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, EmailStr
from sqlalchemy import select

from app.audit import log_action
from app.dependencies import DB, ActiveUser, require
from app.models.member import Member
from app.models.research_group import ResearchGroup
from app.models.user import User, UserRole
from app.rbac import Permission, assert_group_scope, ELEVATED_ROLES
from app.schemas.user import UserOut

router = APIRouter(prefix="/api/members", tags=["members"])


class InviteRequest(BaseModel):
    email: EmailStr
    research_group_id: str | None = None


class MemberOut(BaseModel):
    id: str
    user_id: str | None
    name: str
    email: str
    program: str | None
    batch: str | None
    research_group_id: str | None
    role: str
    joined_date: datetime | None

    model_config = {"from_attributes": True}


async def _adjust_member_count(db, group_id: str, delta: int) -> None:
    result = await db.execute(select(ResearchGroup).where(ResearchGroup.id == group_id))
    group = result.scalar_one_or_none()
    if group:
        group.member_count = max(0, (group.member_count or 0) + delta)


@router.get("", response_model=list[MemberOut])
async def list_members(
    db: DB,
    research_group_id: Annotated[str | None, Query()] = None,
    batch: Annotated[str | None, Query()] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
):
    q = select(Member)
    if research_group_id:
        q = q.where(Member.research_group_id == research_group_id)
    if batch:
        q = q.where(Member.batch == batch)
    q = q.order_by(Member.name).offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.get("/me", response_model=UserOut)
async def get_my_profile(current_user: ActiveUser):
    return current_user


@router.post("/invite", response_model=MemberOut, status_code=status.HTTP_201_CREATED)
async def invite_member(
    body: InviteRequest,
    db: DB,
    current_user: Annotated[User, require(Permission.MEMBER_INVITE)],
):
    target_group_id = body.research_group_id or current_user.research_group_id
    if not target_group_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="No research group specified")

    assert_group_scope(current_user, target_group_id)

    result = await db.execute(select(User).where(User.email == body.email, User.is_active == True))
    target_user = result.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="No active user with that email")

    existing = await db.execute(
        select(Member).where(
            Member.user_id == target_user.id,
            Member.research_group_id == target_group_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status.HTTP_409_CONFLICT, detail="User is already in this group")

    member = Member(
        id=str(uuid.uuid4()),
        user_id=target_user.id,
        name=target_user.name,
        email=target_user.email,
        program=target_user.program,
        batch=target_user.batch,
        research_group_id=target_group_id,
        role=target_user.role.value,
        joined_date=datetime.utcnow(),
    )
    if not target_user.research_group_id:
        target_user.research_group_id = target_group_id

    db.add(member)
    await _adjust_member_count(db, target_group_id, +1)
    await log_action(
        db,
        actor_id=current_user.id, actor_name=current_user.name,
        action="member.invite", target_type="member", target_id=target_user.id,
        detail={"group_id": target_group_id, "email": body.email},
    )
    await db.commit()
    await db.refresh(member)
    return member


@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_member(
    member_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.MEMBER_REMOVE)],
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Member not found")

    group_id = member.research_group_id
    await log_action(
        db,
        actor_id=current_user.id, actor_name=current_user.name,
        action="member.remove", target_type="member", target_id=member.user_id,
        detail={"group_id": group_id, "name": member.name},
    )
    await db.delete(member)
    if group_id:
        await _adjust_member_count(db, group_id, -1)
    await db.commit()
