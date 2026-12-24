from datetime import datetime, timedelta, timezone
import random

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.attempt import AttemptAnswer, ExamAttempt
from app.models.exam import BatchExam
from app.models.question import Question
from app.models.topic import Topic
from app.models.user import User
from app.schemas.attempt import (
    AnswerReviewOut,
    AttemptQuestionOut,
    AttemptResultOut,
    AttemptStartResponse,
    AttemptSubmitRequest,
    PracticeStartRequest,
    TabSwitchResponse,
)
from app.services.grading import grade_and_finalize_attempt

router = APIRouter(prefix="/api/attempts", tags=["Attempts"])


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.post("/practice/start", response_model=AttemptStartResponse)
def start_practice_attempt(
    payload: PracticeStartRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a timed self-practice round for Aptitude, Technical, or Coding."""
    stmt = select(Question).where(Question.round_type == payload.round_type)
    if payload.topic_id is not None:
        stmt = stmt.where(Question.topic_id == payload.topic_id)
    if payload.language is not None:
        stmt = stmt.where(Question.language == payload.language)
    all_matching = list(db.scalars(stmt).all())

    if not all_matching:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No practice questions match the selected filters yet",
        )

    sample_size = min(payload.limit, len(all_matching))
    questions = random.sample(all_matching, sample_size)

    now = datetime.now(timezone.utc)
    duration = 20 if payload.round_type == "coding" else 15
    attempt = ExamAttempt(
        student_id=current_user.id,
        exam_id=None,
        round_type=payload.round_type,
        started_at=now,
        status="in_progress",
    )
    db.add(attempt)
    db.flush()

    for q in questions:
        db.add(
            AttemptAnswer(
                attempt_id=attempt.id,
                question_id=q.id,
                language=q.language,
                is_correct=False,
            )
        )

    db.commit()
    db.refresh(attempt)

    return AttemptStartResponse(
        attempt_id=attempt.id,
        exam_id=None,
        title=f"{payload.round_type.title()} Practice Round",
        round_type=payload.round_type,
        started_at=now,
        duration_minutes=duration,
        expires_at=now + timedelta(minutes=duration),
        max_tab_switches=3,
        tab_switch_count=0,
        questions=[
            AttemptQuestionOut(
                id=q.id,
                topic_id=q.topic_id,
                round_type=q.round_type,
                language=q.language,
                difficulty=q.difficulty,
                prompt=q.prompt,
                options_json=q.options_json,
                starter_code=q.starter_code,
                marks=q.marks,
            )
            for q in questions
        ],
    )


@router.post("/{attempt_id}/tab-switch", response_model=TabSwitchResponse)
def log_tab_switch(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Increment tab_switch_count on blur/visibilitychange; auto-submit if limit is reached."""
    attempt = db.get(ExamAttempt, attempt_id)
    if attempt is None or attempt.student_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")

    max_switches = 3
    if attempt.exam_id is not None:
        exam = db.get(BatchExam, attempt.exam_id)
        if exam is not None:
            max_switches = exam.max_tab_switches

    if attempt.status != "in_progress":
        return TabSwitchResponse(
            attempt_id=attempt.id,
            tab_switch_count=attempt.tab_switch_count,
            max_tab_switches=max_switches,
            auto_submitted=attempt.status == "auto_submitted",
            status=attempt.status,
        )

    attempt.tab_switch_count += 1
    auto_sub = attempt.tab_switch_count > max_switches
    if auto_sub:
        db.commit()
        grade_and_finalize_attempt(db, attempt, submissions=[], auto_submitted=True)
    else:
        db.commit()
        db.refresh(attempt)

    return TabSwitchResponse(
        attempt_id=attempt.id,
        tab_switch_count=attempt.tab_switch_count,
        max_tab_switches=max_switches,
        auto_submitted=auto_sub,
        status=attempt.status,
    )


@router.post("/{attempt_id}/submit", response_model=AttemptResultOut)
def submit_attempt(
    attempt_id: int,
    payload: AttemptSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Grade submitted answers, store marks, and return detailed review."""
    attempt = db.get(ExamAttempt, attempt_id)
    if attempt is None or attempt.student_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")

    if attempt.status != "in_progress":
        return get_attempt_result(attempt_id, db, current_user)

    return grade_and_finalize_attempt(db, attempt, submissions=payload.answers, auto_submitted=False)


@router.get("/{attempt_id}/result", response_model=AttemptResultOut)
def get_attempt_result(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch a previously graded attempt's result & review."""
    attempt = db.get(ExamAttempt, attempt_id)
    if attempt is None or (attempt.student_id != current_user.id and current_user.role != "teacher"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")

    reviews: list[AnswerReviewOut] = []
    wrong_topics: list[str] = []
    for ans in attempt.answers:
        q = db.get(Question, ans.question_id)
        if q is None:
            continue
        if not ans.is_correct:
            t = db.get(Topic, q.topic_id)
            if t:
                wrong_topics.append(t.name)
        reviews.append(
            AnswerReviewOut(
                question_id=q.id,
                prompt=q.prompt,
                round_type=q.round_type,
                selected_option=ans.selected_option,
                submitted_code=ans.submitted_code,
                correct_answer=q.correct_answer,
                explanation=q.explanation,
                is_correct=ans.is_correct,
                marks_awarded=float(ans.marks_awarded),
                max_marks=q.marks,
            )
        )

    pct = round((float(attempt.total_score) / float(attempt.max_score)) * 100, 1) if float(attempt.max_score) > 0 else 0.0
    weakest = wrong_topics[0] if wrong_topics else None
    summary = (
        f"You scored {pct}% ({float(attempt.total_score):g}/{float(attempt.max_score):g}). "
        + (f"Focus on {weakest} next." if weakest else "Great accuracy across all questions!")
    )
    return AttemptResultOut(
        attempt_id=attempt.id,
        exam_id=attempt.exam_id,
        round_type=attempt.round_type,
        status=attempt.status,
        started_at=_as_utc(attempt.started_at),
        submitted_at=_as_utc(attempt.submitted_at) if attempt.submitted_at else None,
        total_score=float(attempt.total_score),
        max_score=float(attempt.max_score),
        percentage=pct,
        delta_vs_previous=None,
        tab_switch_count=attempt.tab_switch_count,
        weakest_topic=weakest,
        ai_summary=summary,
        answers=reviews,
    )
