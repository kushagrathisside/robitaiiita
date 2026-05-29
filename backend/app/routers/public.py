"""
Public read-only endpoints — no authentication required.

Serves the public-facing pages that need live DB data:
  GET  /api/public/mentors    — CIR Head + Faculty with extended faculty profiles
  GET  /api/public/committee  — Management Committee members with position_title/portfolio
  POST /api/public/contact    — Contact form submission (emails admin if SMTP configured)
"""
from pydantic import BaseModel, EmailStr
from fastapi import APIRouter
from sqlalchemy import select

from app.config import settings
from app.dependencies import DB
from app.email import send_contact_message
from app.models.faculty_profile import FacultyProfile
from app.models.user import User, UserRole

router = APIRouter(prefix="/api/public", tags=["public"])


# ── Response shapes ────────────────────────────────────────────────────────────

class MentorOut(BaseModel):
    id: str
    name: str
    role: UserRole
    position_title: str | None = None
    bio: str | None = None
    avatar_path: str | None = None
    github_url: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    # Faculty profile extension
    department: str | None = None
    designation: str | None = None
    office: str | None = None
    research_interests: str | None = None
    joining_year: str | None = None

    model_config = {"from_attributes": True}


class CommitteeMemberOut(BaseModel):
    id: str
    name: str
    role: UserRole
    position_title: str | None = None
    batch: str | None = None
    program: str | None = None
    bio: str | None = None
    avatar_path: str | None = None
    github_url: str | None = None
    linkedin_url: str | None = None

    model_config = {"from_attributes": True}


# ── Endpoints ──────────────────────────────────────────────────────────────────

@router.get("/mentors", response_model=list[MentorOut])
async def list_mentors(db: DB):
    """
    Returns all CIR Head and Faculty users with their extended faculty profiles.
    CIR Head appears first (sorted by role then name).
    """
    result = await db.execute(
        select(User)
        .where(
            User.role.in_([UserRole.cir_head, UserRole.faculty]),
            User.is_active == True,
        )
        .order_by(User.role, User.name)
    )
    users = result.scalars().all()

    # Batch-load faculty profiles
    user_ids = [u.id for u in users]
    fp_result = await db.execute(
        select(FacultyProfile).where(FacultyProfile.user_id.in_(user_ids))
    )
    fp_map = {fp.user_id: fp for fp in fp_result.scalars().all()}

    out = []
    for u in users:
        fp = fp_map.get(u.id)
        out.append(MentorOut(
            id=u.id,
            name=u.name,
            role=u.role,
            position_title=u.position_title,
            bio=u.bio,
            avatar_path=u.avatar_path,
            github_url=u.github_url,
            linkedin_url=u.linkedin_url,
            portfolio_url=u.portfolio_url,
            department=fp.department if fp else None,
            designation=fp.designation if fp else None,
            office=fp.office if fp else None,
            research_interests=fp.research_interests if fp else None,
            joining_year=fp.joining_year if fp else None,
        ))
    return out


class ContactRequest(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str


@router.post("/contact", status_code=204)
async def submit_contact(body: ContactRequest):
    """
    Stores a contact form submission. If SMTP is configured the message is
    forwarded to the admin address; otherwise the request succeeds silently
    (useful in dev where email is unconfigured).
    """
    await send_contact_message(
        sender_name=body.name,
        sender_email=str(body.email),
        subject=body.subject,
        message=body.message,
    )


@router.get("/committee", response_model=list[CommitteeMemberOut])
async def list_committee(db: DB):
    """
    Returns Management Committee members ordered so that President appears first,
    then all other portfolio leads alphabetically by name.
    """
    result = await db.execute(
        select(User)
        .where(
            User.role == UserRole.management_committee,
            User.is_active == True,
        )
        .order_by(User.name)
    )
    members = result.scalars().all()

    # President first, rest alphabetical
    president = [m for m in members if m.position_title == "President"]
    others = [m for m in members if m.position_title != "President"]
    return [
        CommitteeMemberOut(
            id=u.id, name=u.name, role=u.role, position_title=u.position_title,
            batch=u.batch, program=u.program, bio=u.bio, avatar_path=u.avatar_path,
            github_url=u.github_url, linkedin_url=u.linkedin_url,
        )
        for u in (president + others)
    ]
