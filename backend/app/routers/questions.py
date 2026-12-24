from typing import Literal
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.question import Question
from app.models.user import User
from app.schemas.practice import QuestionStudentOut

router = APIRouter(prefix="/api/questions", tags=["Practice"])


@router.get("", response_model=list[QuestionStudentOut])
def list_questions(
    topic_id: int | None = Query(default=None),
    round_type: Literal["aptitude", "technical", "coding"] | None = Query(default=None),
    language: Literal["c", "cpp", "java", "python"] | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Fetch practice questions filtered by topic, round_type, or language."""
    stmt = select(Question).order_by(Question.id)
    if topic_id is not None:
        stmt = stmt.where(Question.topic_id == topic_id)
    if round_type is not None:
        stmt = stmt.where(Question.round_type == round_type)
    if language is not None:
        stmt = stmt.where(Question.language == language)
    return list(db.scalars(stmt).all())
