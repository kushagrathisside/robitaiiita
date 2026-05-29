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
    role_in_group: str          # 'lead' | 'member'
    system_role: str            # UserRole value
    position_title: str | None = None
    joined_date: datetime | None
    avatar_path: str | None = None

    model_config = {"from_attributes": True}


async def _adjust_member_count(db, group_id: str, delta: int) -> None:
    result = await db.execute(select(ResearchGroup).where(ResearchGroup.id == group_id))
    group = result.scalar_one_or_none()
    if group:
        group.member_count = max(0, (group.member_count or 0) + delta)


async def _rows_to_members(rows) -> list[MemberOut]:
    """Convert JOIN result rows (RowMapping) into MemberOut objects."""
    out = []
    for r in rows:
        out.append(MemberOut(
            id=r["id"],
            user_id=r["user_id"],
            name=r["name"],
            email=r["email"],
            program=r["program"],
            batch=r["batch"],
            research_group_id=r["research_group_id"],
            role_in_group=r["role_in_group"],
            system_role=r["system_role"],
            position_title=r["position_title"],
            joined_date=r["joined_date"],
            avatar_path=r["avatar_path"],
        ))
    return out


def _member_select():
    return (
        select(
            Member.id,
            Member.user_id,
            Member.research_group_id,
            Member.role_in_group,
            Member.joined_date,
            User.name,
            User.email,
            User.program,
            User.batch,
            User.role.label("system_role"),
            User.position_title,
            User.avatar_path,
        )
        .join(User, Member.user_id == User.id, isouter=True)
    )


@router.get("", response_model=list[MemberOut])
async def list_members(
    db: DB,
    research_group_id: Annotated[str | None, Query()] = None,
    batch: Annotated[str | None, Query()] = None,
    role: Annotated[str | None, Query(description="Filter by system role (UserRole value)")] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
):
    q = _member_select()
    if research_group_id:
        q = q.where(Member.research_group_id == research_group_id)
    if batch:
        q = q.where(User.batch == batch)
    if role:
        q = q.where(User.role == role)
    q = q.order_by(User.name).offset(skip).limit(limit)
    result = await db.execute(q)
    return await _rows_to_members(result.mappings().all())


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

    role_in_group = "lead" if target_user.role == UserRole.research_group_lead else "member"
    member = Member(
        id=str(uuid.uuid4()),
        user_id=target_user.id,
        research_group_id=target_group_id,
        role_in_group=role_in_group,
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

    # Fetch the newly created member with user data
    rows = await db.execute(
        _member_select().where(Member.id == member.id)
    )
    members = await _rows_to_members(rows.mappings().all())
    return members[0]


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

    assert_group_scope(current_user, member.research_group_id or "")
    group_id = member.research_group_id
    await log_action(
        db,
        actor_id=current_user.id, actor_name=current_user.name,
        action="member.remove", target_type="member", target_id=member.user_id,
        detail={"group_id": group_id},
    )
    await db.delete(member)
    if group_id:
        await _adjust_member_count(db, group_id, -1)
    await db.commit()
