"""Full-text search across members, resources, notices, and news.

Uses PostgreSQL's websearch_to_tsquery + to_tsvector inline (no stored
generated columns required). For larger datasets, add GIN indexes on
to_tsvector expressions — see upgradations.md §4.
"""
from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import BaseModel
from sqlalchemy import select, func, or_
from sqlalchemy.dialects.postgresql import REGCONFIG

from app.dependencies import DB, ActiveUser
from app.models.member import Member
from app.models.news import NewsArticle
from app.models.notice import Notice
from app.models.resource import Resource
from app.models.user import User

router = APIRouter(prefix="/api/search", tags=["search"])

_LANG = "english"


class SearchResult(BaseModel):
    type: str      # "member" | "resource" | "notice" | "news"
    id: str
    title: str
    subtitle: str | None = None
    url: str       # frontend path


@router.get("", response_model=list[SearchResult])
async def search(
    db: DB,
    _: ActiveUser,
    q: Annotated[str, Query(min_length=2, max_length=200)],
    types: Annotated[str | None, Query()] = None,  # comma-separated: member,resource,notice,news
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
):
    want = set(types.split(",")) if types else {"member", "resource", "notice", "news"}
    results: list[SearchResult] = []
    per_type = max(limit // len(want), 5)

    # ── Members ───────────────────────────────────────────────────────────────
    if "member" in want:
        tsq = func.websearch_to_tsquery(_LANG, q)
        vec = func.to_tsvector(
            _LANG,
            func.coalesce(User.name, "") + " " + func.coalesce(User.bio, ""),
        )
        rows = (await db.execute(
            select(User.id, User.name, User.role, User.batch)
            .where(User.is_active == True)
            .where(vec.op("@@")(tsq))
            .limit(per_type)
        )).all()
        for r in rows:
            results.append(SearchResult(
                type="member",
                id=r.id,
                title=r.name,
                subtitle=f"{r.role} · Batch {r.batch}" if r.batch else r.role,
                url=f"/members/students/{r.id}",
            ))

    # ── Resources ─────────────────────────────────────────────────────────────
    if "resource" in want:
        tsq = func.websearch_to_tsquery(_LANG, q)
        vec = func.to_tsvector(
            _LANG,
            func.coalesce(Resource.title, "") + " " + func.coalesce(Resource.description, ""),
        )
        rows = (await db.execute(
            select(Resource.id, Resource.title, Resource.resource_type, Resource.uploaded_by_name)
            .where(vec.op("@@")(tsq))
            .limit(per_type)
        )).all()
        for r in rows:
            results.append(SearchResult(
                type="resource",
                id=r.id,
                title=r.title,
                subtitle=f"{r.resource_type} · {r.uploaded_by_name}",
                url="/portal/resources",
            ))

    # ── Notices ───────────────────────────────────────────────────────────────
    if "notice" in want:
        tsq = func.websearch_to_tsquery(_LANG, q)
        vec = func.to_tsvector(
            _LANG,
            func.coalesce(Notice.title, "") + " " + func.coalesce(Notice.body, ""),
        )
        rows = (await db.execute(
            select(Notice.id, Notice.title, Notice.category, Notice.posted_by)
            .where(vec.op("@@")(tsq))
            .limit(per_type)
        )).all()
        for r in rows:
            results.append(SearchResult(
                type="notice",
                id=r.id,
                title=r.title,
                subtitle=f"{r.category} · {r.posted_by}",
                url="/portal/notices",
            ))

    # ── News ──────────────────────────────────────────────────────────────────
    if "news" in want:
        tsq = func.websearch_to_tsquery(_LANG, q)
        vec = func.to_tsvector(
            _LANG,
            func.coalesce(NewsArticle.title, "") + " " + func.coalesce(NewsArticle.excerpt, ""),
        )
        rows = (await db.execute(
            select(NewsArticle.id, NewsArticle.title, NewsArticle.category)
            .where(vec.op("@@")(tsq))
            .limit(per_type)
        )).all()
        for r in rows:
            results.append(SearchResult(
                type="news",
                id=r.id,
                title=r.title,
                subtitle=r.category,
                url=f"/news/{r.id}",
            ))

    return results[:limit]
