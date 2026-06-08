from datetime import datetime
from pydantic import BaseModel

REACTION_TYPES = ["support", "collaborate", "interesting"]


class TopicLink(BaseModel):
    label: str
    url: str


class HotTopicCreate(BaseModel):
    title: str
    body: str
    links: list[TopicLink] = []
    tags: list[str] = []


class HotTopicUpdate(BaseModel):
    title: str | None = None
    body: str | None = None
    links: list[TopicLink] | None = None
    tags: list[str] | None = None


class HotTopicOut(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    title: str
    body: str
    author_id: str
    author_name: str
    author_role: str
    links: list[dict] = []
    tags: list[str] = []
    created_at: datetime
    updated_at: datetime
    # enriched in router
    reaction_counts: dict[str, int] = {}
    user_reaction: str | None = None
    comment_count: int = 0


class CommentOut(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    topic_id: str
    author_id: str
    author_name: str
    body: str
    created_at: datetime


class CommentCreate(BaseModel):
    body: str


class ReactionIn(BaseModel):
    reaction_type: str | None = None  # None = remove reaction
