import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select, func

from app.dependencies import DB, ActiveUser, require
from app.models.hot_topic import HotTopic, HotTopicReaction, HotTopicComment
from app.models.user import User
from app.rbac import Permission, assert_owner_or_elevated
from app.schemas.hot_topic import (
    HotTopicCreate, HotTopicUpdate, HotTopicOut,
    CommentCreate, CommentOut, ReactionIn, REACTION_TYPES,
)

router = APIRouter(prefix="/api/hot-topics", tags=["hot-topics"])


async def _enrich(topic: HotTopic, db, current_user_id: str) -> HotTopicOut:
    """Attach reaction counts, current user's reaction, and comment count."""
    out = HotTopicOut.model_validate(topic)

    # Reaction counts per type
    counts: dict[str, int] = {rt: 0 for rt in REACTION_TYPES}
    rc = await db.execute(
        select(HotTopicReaction.reaction_type, func.count().label("n"))
        .where(HotTopicReaction.topic_id == topic.id)
        .group_by(HotTopicReaction.reaction_type)
    )
    for row in rc.all():
        counts[row.reaction_type] = row.n
    out.reaction_counts = counts

    # Current user's reaction
    ur = await db.execute(
        select(HotTopicReaction.reaction_type)
        .where(HotTopicReaction.topic_id == topic.id, HotTopicReaction.user_id == current_user_id)
    )
    row = ur.scalar_one_or_none()
    out.user_reaction = row

    # Comment count
    cc = await db.execute(
        select(func.count()).where(HotTopicComment.topic_id == topic.id)
    )
    out.comment_count = cc.scalar_one()

    return out


@router.get("", response_model=list[HotTopicOut])
async def list_topics(
    db: DB,
    current_user: ActiveUser,
    tag: Annotated[str | None, Query()] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 15,
):
    q = select(HotTopic)
    if tag:
        q = q.where(HotTopic.tags.any(tag))
    q = q.order_by(HotTopic.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(q)
    topics = result.scalars().all()
    return [await _enrich(t, db, current_user.id) for t in topics]


@router.post("", response_model=HotTopicOut, status_code=status.HTTP_201_CREATED)
async def create_topic(
    body: HotTopicCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.HOT_TOPIC_POST)],
):
    topic = HotTopic(
        id=str(uuid.uuid4()),
        title=body.title,
        body=body.body,
        links=[lnk.model_dump() for lnk in body.links],
        tags=body.tags,
        author_id=current_user.id,
        author_name=current_user.name,
        author_role=current_user.role.value,
    )
    db.add(topic)
    await db.commit()
    await db.refresh(topic)
    return await _enrich(topic, db, current_user.id)


@router.get("/{topic_id}", response_model=HotTopicOut)
async def get_topic(topic_id: str, db: DB, current_user: ActiveUser):
    result = await db.execute(select(HotTopic).where(HotTopic.id == topic_id))
    topic = result.scalar_one_or_none()
    if not topic:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Post not found")
    return await _enrich(topic, db, current_user.id)


@router.patch("/{topic_id}", response_model=HotTopicOut)
async def update_topic(
    topic_id: str,
    body: HotTopicUpdate,
    db: DB,
    current_user: ActiveUser,
):
    result = await db.execute(select(HotTopic).where(HotTopic.id == topic_id))
    topic = result.scalar_one_or_none()
    if not topic:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Post not found")
    assert_owner_or_elevated(current_user, topic.author_id)
    updates = body.model_dump(exclude_unset=True)
    if "links" in updates and updates["links"] is not None:
        updates["links"] = [lnk.model_dump() if hasattr(lnk, "model_dump") else lnk for lnk in updates["links"]]
    for key, value in updates.items():
        setattr(topic, key, value)
    await db.commit()
    await db.refresh(topic)
    return await _enrich(topic, db, current_user.id)


@router.delete("/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_topic(topic_id: str, db: DB, current_user: ActiveUser):
    result = await db.execute(select(HotTopic).where(HotTopic.id == topic_id))
    topic = result.scalar_one_or_none()
    if not topic:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Post not found")
    assert_owner_or_elevated(current_user, topic.author_id)
    await db.delete(topic)
    await db.commit()


# ── Reactions ─────────────────────────────────────────────────────────────────

@router.post("/{topic_id}/react", status_code=status.HTTP_204_NO_CONTENT)
async def react_to_topic(topic_id: str, body: ReactionIn, db: DB, current_user: ActiveUser):
    topic = await db.get(HotTopic, topic_id)
    if not topic:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Post not found")

    existing = await db.get(HotTopicReaction, (topic_id, current_user.id))

    if body.reaction_type is None:
        # Remove reaction
        if existing:
            await db.delete(existing)
            await db.commit()
        return

    if body.reaction_type not in REACTION_TYPES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid reaction type")

    if existing:
        existing.reaction_type = body.reaction_type
    else:
        db.add(HotTopicReaction(
            topic_id=topic_id,
            user_id=current_user.id,
            reaction_type=body.reaction_type,
        ))
    await db.commit()


# ── Comments ──────────────────────────────────────────────────────────────────

@router.get("/{topic_id}/comments", response_model=list[CommentOut])
async def list_comments(topic_id: str, db: DB, _: ActiveUser):
    result = await db.execute(
        select(HotTopicComment)
        .where(HotTopicComment.topic_id == topic_id)
        .order_by(HotTopicComment.created_at)
    )
    return result.scalars().all()


@router.post("/{topic_id}/comments", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
async def add_comment(topic_id: str, body: CommentCreate, db: DB, current_user: ActiveUser):
    topic = await db.get(HotTopic, topic_id)
    if not topic:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Post not found")
    comment = HotTopicComment(
        id=str(uuid.uuid4()),
        topic_id=topic_id,
        author_id=current_user.id,
        author_name=current_user.name,
        body=body.body,
    )
    db.add(comment)
    await db.commit()
    await db.refresh(comment)
    return comment


@router.delete("/{topic_id}/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(topic_id: str, comment_id: str, db: DB, current_user: ActiveUser):
    result = await db.execute(
        select(HotTopicComment).where(
            HotTopicComment.id == comment_id,
            HotTopicComment.topic_id == topic_id,
        )
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Comment not found")
    assert_owner_or_elevated(current_user, comment.author_id)
    await db.delete(comment)
    await db.commit()
