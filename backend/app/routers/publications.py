import uuid
from typing import Annotated

import httpx
from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.dependencies import DB, ActiveUser
from app.models.publication import Publication
from app.models.user import User
from app.rbac import assert_owner_or_elevated
from app.schemas.user import PublicationCreate, PublicationOut, PublicationUpdate

router = APIRouter(prefix="/api/publications", tags=["publications"])

_CROSSREF = "https://api.crossref.org/works/{doi}"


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


@router.get("/import-doi", response_model=PublicationCreate)
async def import_from_doi(
    _: ActiveUser,
    doi: Annotated[str, Query(min_length=5)],
):
    """Call CrossRef to pre-fill publication fields from a DOI.
    Returns an unpersisted PublicationCreate payload — the client confirms then POSTs to /api/publications.
    """
    url = _CROSSREF.format(doi=doi.lstrip("https://doi.org/").lstrip("doi:"))
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(url, headers={"User-Agent": "Robita-Portal/1.0"})
        if r.status_code == 404:
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="DOI not found on CrossRef")
        r.raise_for_status()
        work = r.json().get("message", {})
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, detail="CrossRef lookup failed")

    title = work.get("title", [""])[0] or ""
    year = None
    if pub_date := work.get("published-print") or work.get("published-online"):
        parts = pub_date.get("date-parts", [[]])[0]
        year = parts[0] if parts else None
    venue_parts = work.get("container-title") or []
    venue = venue_parts[0] if venue_parts else None
    authors_list = work.get("author", [])
    authors = ", ".join(
        f"{a.get('given', '')} {a.get('family', '')}".strip()
        for a in authors_list[:6]
    ) or None

    return PublicationCreate(
        title=title,
        venue=venue,
        year=year,
        url=f"https://doi.org/{doi}",
        authors=authors,
    )


@router.delete("/{pub_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_publication(pub_id: str, db: DB, current_user: ActiveUser):
    result = await db.execute(select(Publication).where(Publication.id == pub_id))
    pub = result.scalar_one_or_none()
    if not pub:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Publication not found")
    assert_owner_or_elevated(current_user, pub.user_id)
    await db.delete(pub)
    await db.commit()
