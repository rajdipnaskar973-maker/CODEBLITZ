from typing import Literal
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.topic import Topic
from app.models.user import User
from app.schemas.practice import TopicOut

router = APIRouter(prefix="/api/topics", tags=["Practice"])


@router.get("", response_model=list[TopicOut])
def list_topics(
    round_type: Literal["aptitude", "technical", "coding"] | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """List preparation topics, optionally filtered by round_type."""
    stmt = select(Topic).order_by(Topic.id)
    if round_type is not None:
        stmt = stmt.where(Topic.round_type == round_type)
    return list(db.scalars(stmt).all())
