import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.dependencies import DB, ActiveUser, require
from app.models.news import NewsArticle
from app.models.user import User
from app.rbac import Permission
from app.schemas.news import NewsOut, NewsCreate

router = APIRouter(prefix="/api/news", tags=["news"])


@router.get("", response_model=list[NewsOut])
async def list_news(
    db: DB,
    category: Annotated[str | None, Query()] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
):
    q = select(NewsArticle)
    if category:
        q = q.where(NewsArticle.category == category)
    q = q.order_by(NewsArticle.published_date.desc()).offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.get("/{article_id}", response_model=NewsOut)
async def get_news(article_id: str, db: DB):
    result = await db.execute(select(NewsArticle).where(NewsArticle.id == article_id))
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Article not found")
    return article


@router.post("", response_model=NewsOut, status_code=status.HTTP_201_CREATED)
async def create_news(
    body: NewsCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.NEWS_CREATE)],
):
    article = NewsArticle(id=str(uuid.uuid4()), **body.model_dump())
    db.add(article)
    await db.commit()
    await db.refresh(article)
    return article


@router.patch("/{article_id}", response_model=NewsOut)
async def update_news(
    article_id: str,
    body: NewsCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.NEWS_UPDATE)],
):
    result = await db.execute(select(NewsArticle).where(NewsArticle.id == article_id))
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Article not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(article, key, value)
    await db.commit()
    await db.refresh(article)
    return article


@router.delete("/{article_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_news(
    article_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.NEWS_DELETE)],
):
    result = await db.execute(select(NewsArticle).where(NewsArticle.id == article_id))
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Article not found")
    await db.delete(article)
    await db.commit()
