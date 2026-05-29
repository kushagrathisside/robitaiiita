import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select

from app.audit import log_action
from app.dependencies import DB, ActiveUser, require
from app.models.event import Event
from app.models.user import User
from app.rbac import Permission
from app.schemas.event import EventCreate, EventOut, EventUpdate

router = APIRouter(prefix="/api/events", tags=["events"])

# MC and above can create events
_CAN_MANAGE = [Permission.NOTICE_CREATE]   # reuse MC+ permission


@router.get("", response_model=list[EventOut])
async def list_events(
    db: DB,
    _: ActiveUser,
    upcoming_only: Annotated[bool, Query()] = True,
    limit: Annotated[int, Query(ge=1, le=100)] = 10,
):
    q = select(Event)
    if upcoming_only:
        q = q.where(Event.event_date >= datetime.now(timezone.utc))
    q = q.order_by(Event.event_date.asc()).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
async def create_event(
    body: EventCreate,
    db: DB,
    current_user: Annotated[User, require(Permission.NOTICE_CREATE)],
):
    event = Event(
        id=str(uuid.uuid4()),
        created_by_id=current_user.id,
        **body.model_dump(),
    )
    db.add(event)
    await log_action(db, actor_id=current_user.id, actor_name=current_user.name,
                     action="event.create", target_type="event", target_id=event.id,
                     detail={"title": body.title})
    await db.commit()
    await db.refresh(event)
    return event


@router.patch("/{event_id}", response_model=EventOut)
async def update_event(
    event_id: str,
    body: EventUpdate,
    db: DB,
    current_user: Annotated[User, require(Permission.NOTICE_CREATE)],
):
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Event not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(event, key, value)
    await db.commit()
    await db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: str,
    db: DB,
    current_user: Annotated[User, require(Permission.NOTICE_DELETE)],
):
    result = await db.execute(select(Event).where(Event.id == event_id))
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Event not found")
    await db.delete(event)
    await db.commit()
