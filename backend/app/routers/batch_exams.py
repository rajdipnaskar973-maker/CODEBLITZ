from datetime import datetime, timedelta, timezone
import random
import re

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.attempt import AttemptAnswer, ExamAttempt
from app.models.exam import BatchExam
from app.models.question import Question
from app.models.user import User
from app.schemas.attempt import AttemptQuestionOut, AttemptStartResponse, BatchExamResolveOut

router = APIRouter(prefix="/api/batch-exams", tags=["Batch Exams"])


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _extract_code_or_token(raw_input: str) -> str:
    """Accept a raw join code (BATCH-7K9P), a share_token, or a full WhatsApp URL."""
    cleaned = raw_input.strip()
    match = re.search(r"(BATCH-[A-Z0-9]{4,8})", cleaned.upper())
    if match:
        return match.group(1)
    if "token=" in cleaned:
        return cleaned.split("token=")[-1].split("&")[0].strip()
    if "/" in cleaned:
        return cleaned.rstrip("/").split("/")[-1].strip()
    return cleaned


@router.get("/resolve", response_model=BatchExamResolveOut)
def resolve_batch_exam(
    input: str = Query(..., min_length=3, description="Join code, share token, or WhatsApp invite URL"),
    db: Session = Depends(get_db),
):
    """Resolve a pasted WhatsApp link, share_token, or join_code to exam metadata."""
    key = _extract_code_or_token(input)
    exam = db.scalar(
        select(BatchExam).where((BatchExam.join_code == key.upper()) | (BatchExam.share_token == key))
    )
    if exam is None or not exam.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active batch exam found for that code or link",
        )

    teacher = db.get(User, exam.teacher_id)
    return BatchExamResolveOut(
        id=exam.id,
        title=exam.title,
        description=exam.description,
        join_code=exam.join_code,
        share_token=exam.share_token,
        duration_minutes=exam.duration_minutes,
        starts_at=_as_utc(exam.starts_at),
        ends_at=_as_utc(exam.ends_at),
        max_tab_switches=exam.max_tab_switches,
        is_active=exam.is_active,
        question_count=len(exam.exam_questions),
        teacher_name=teacher.full_name if teacher else "Instructor",
    )


@router.post("/{exam_id}/start", response_model=AttemptStartResponse)
def start_batch_exam(
    exam_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Validate exam window, prevent duplicate submissions, and start a proctored attempt."""
    exam = db.get(BatchExam, exam_id)
    if exam is None or not exam.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch exam not found")

    now = datetime.now(timezone.utc)
    if now < _as_utc(exam.starts_at):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This batch exam has not started yet")
    if now > _as_utc(exam.ends_at):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This batch exam window has closed")

    existing = db.scalar(
        select(ExamAttempt).where(
            ExamAttempt.student_id == current_user.id,
            ExamAttempt.exam_id == exam.id,
        )
    )
    if existing is not None and existing.status != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already completed this batch exam",
        )

    if existing is None:
        attempt = ExamAttempt(
            student_id=current_user.id,
            exam_id=exam.id,
            round_type="mixed",
            started_at=now,
            status="in_progress",
        )
        db.add(attempt)
        db.flush()

        # Randomize question order (and subset if pool > 10) per student so 2-20 students don't get identical papers
        pool = list(exam.exam_questions)
        rng = random.Random(f"exam-{exam.id}-student-{current_user.id}")
        rng.shuffle(pool)
        if len(pool) > 10:
            pool = pool[:10]

        for link in pool:
            q = db.get(Question, link.question_id)
            if q is not None:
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
    else:
        attempt = existing

    # Return the exact randomized questions assigned to this student's attempt
    assigned_links = {link.question_id: link.marks for link in exam.exam_questions}
    questions_out: list[AttemptQuestionOut] = []
    for ans in attempt.answers:
        q = db.get(Question, ans.question_id)
        if q is not None:
            questions_out.append(
                AttemptQuestionOut(
                    id=q.id,
                    topic_id=q.topic_id,
                    round_type=q.round_type,
                    language=q.language,
                    difficulty=q.difficulty,
                    prompt=q.prompt,
                    options_json=q.options_json,
                    starter_code=q.starter_code,
                    marks=assigned_links.get(q.id, q.marks),
                )
            )

    started_at = _as_utc(attempt.started_at)
    return AttemptStartResponse(
        attempt_id=attempt.id,
        exam_id=exam.id,
        title=exam.title,
        round_type=attempt.round_type,
        started_at=started_at,
        duration_minutes=exam.duration_minutes,
        expires_at=started_at + timedelta(minutes=exam.duration_minutes),
        max_tab_switches=exam.max_tab_switches,
        tab_switch_count=attempt.tab_switch_count,
        questions=questions_out,
    )
