import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.dependencies import DB, ActiveUser
from app.models.publication import Publication
from app.models.user import User
from app.rbac import assert_owner_or_elevated
from app.schemas.user import PublicationCreate, PublicationOut, PublicationUpdate

router = APIRouter(prefix="/api/publications", tags=["publications"])


@router.get("", response_model=list[PublicationOut])
async def list_publications(
    db: DB,
    user_id: Annotated[str, Query()],
):
    result = await db.execute(
        select(Publication)
        .where(Publication.user_id == user_id)
        .order_by(Publication.year.desc().nullslast())
    )
    return result.scalars().all()


@router.post("", response_model=PublicationOut, status_code=status.HTTP_201_CREATED)
async def create_publication(body: PublicationCreate, db: DB, current_user: ActiveUser):
    pub = Publication(id=str(uuid.uuid4()), user_id=current_user.id, **body.model_dump())
    db.add(pub)
    await db.commit()
    await db.refresh(pub)
    return pub


@router.patch("/{pub_id}", response_model=PublicationOut)
async def update_publication(
    pub_id: str, body: PublicationUpdate, db: DB, current_user: ActiveUser
):
    result = await db.execute(select(Publication).where(Publication.id == pub_id))
    pub = result.scalar_one_or_none()
    if not pub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Publication not found")
    assert_owner_or_elevated(current_user, pub.user_id)
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(pub, key, value)
    await db.commit()
    await db.refresh(pub)
    return pub


@router.delete("/{pub_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_publication(pub_id: str, db: DB, current_user: ActiveUser):
    result = await db.execute(select(Publication).where(Publication.id == pub_id))
    pub = result.scalar_one_or_none()
    if not pub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Publication not found")
    assert_owner_or_elevated(current_user, pub.user_id)
    await db.delete(pub)
    await db.commit()
