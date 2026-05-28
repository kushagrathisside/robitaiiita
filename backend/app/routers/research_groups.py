from fastapi import APIRouter
from sqlalchemy import select

from app.dependencies import DB
from app.models.research_group import ResearchGroup
from app.schemas.research_group import ResearchGroupOut

router = APIRouter(prefix="/api/research-groups", tags=["research-groups"])


@router.get("", response_model=list[ResearchGroupOut])
async def list_research_groups(db: DB):
    result = await db.execute(select(ResearchGroup).order_by(ResearchGroup.name))
    return result.scalars().all()


@router.get("/{group_id}", response_model=ResearchGroupOut)
async def get_research_group(group_id: str, db: DB):
    from fastapi import HTTPException, status
    result = await db.execute(select(ResearchGroup).where(ResearchGroup.id == group_id))
    group = result.scalar_one_or_none()
    if not group:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Research group not found")
    return group
