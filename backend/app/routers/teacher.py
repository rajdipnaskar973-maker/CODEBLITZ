import secrets
import string

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import require_teacher
from app.models.attempt import ExamAttempt
from app.models.exam import BatchExam, BatchExamQuestion
from app.models.question import Question
from app.models.topic import Topic
from app.models.user import User
from app.schemas.attempt import ExamLeaderboardEntry
from app.schemas.exam import BatchExamCreate, BatchExamOut
from app.schemas.practice import QuestionCreate, QuestionTeacherOut

router = APIRouter(prefix="/api/teacher", tags=["Teacher"])

_CODE_ALPHABET = string.ascii_uppercase + string.digits


def _generate_unique_join_code(db: Session) -> str:
    """Generate a unique human-friendly join code like BATCH-7K9P."""
    for _ in range(10):
        suffix = "".join(secrets.choice(_CODE_ALPHABET) for _ in range(4))
        code = f"BATCH-{suffix}"
        if db.scalar(select(BatchExam.id).where(BatchExam.join_code == code)) is None:
            return code
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Could not generate unique join code",
    )


@router.post("/questions", response_model=QuestionTeacherOut, status_code=status.HTTP_201_CREATED)
def create_question(
    payload: QuestionCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_teacher),
):
    """Create a custom MCQ or coding question (teacher only)."""
    topic = db.get(Topic, payload.topic_id)
    if topic is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found")

    question = Question(
        topic_id=payload.topic_id,
        created_by=teacher.id,
        round_type=payload.round_type,
        language=payload.language,
        difficulty=payload.difficulty,
        prompt=payload.prompt,
        options_json=payload.options_json,
        correct_answer=payload.correct_answer,
        starter_code=payload.starter_code,
        test_cases_json=payload.test_cases_json,
        explanation=payload.explanation,
        marks=payload.marks,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.post("/exams", response_model=BatchExamOut, status_code=status.HTTP_201_CREATED)
def create_batch_exam(
    payload: BatchExamCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_teacher),
):
    """Create a scheduled batch exam with a unique join_code and share_token."""
    if payload.ends_at <= payload.starts_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ends_at must be after starts_at",
        )

    exam = BatchExam(
        teacher_id=teacher.id,
        title=payload.title.strip(),
        description=payload.description,
        join_code=_generate_unique_join_code(db),
        share_token=secrets.token_urlsafe(32),
        duration_minutes=payload.duration_minutes,
        starts_at=payload.starts_at,
        ends_at=payload.ends_at,
        max_tab_switches=payload.max_tab_switches,
        is_active=True,
    )
    db.add(exam)
    db.flush()

    for idx, q_item in enumerate(payload.questions):
        question = db.get(Question, q_item.question_id)
        if question is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Question {q_item.question_id} not found",
            )
        db.add(
            BatchExamQuestion(
                exam_id=exam.id,
                question_id=q_item.question_id,
                order_index=q_item.order_index if q_item.order_index else idx,
                marks=q_item.marks,
            )
        )

    db.commit()
    db.refresh(exam)
    return exam


@router.get("/exams", response_model=list[BatchExamOut])
def list_teacher_exams(
    db: Session = Depends(get_db),
    teacher: User = Depends(require_teacher),
):
    """List all batch exams created by the authenticated teacher."""
    stmt = (
        select(BatchExam)
        .where(BatchExam.teacher_id == teacher.id)
        .order_by(BatchExam.created_at.desc())
    )
    return list(db.scalars(stmt).all())


@router.get("/exams/{exam_id}/results", response_model=list[ExamLeaderboardEntry])
def get_exam_results(
    exam_id: int,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_teacher),
):
    """Return student leaderboard, scores, and tab-switch flags for a teacher's batch exam."""
    exam = db.get(BatchExam, exam_id)
    if exam is None or exam.teacher_id != teacher.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch exam not found")

    attempts = list(
        db.scalars(
            select(ExamAttempt)
            .where(ExamAttempt.exam_id == exam.id)
            .order_by(ExamAttempt.total_score.desc(), ExamAttempt.tab_switch_count.asc())
        ).all()
    )

    entries: list[ExamLeaderboardEntry] = []
    for att in attempts:
        stu = db.get(User, att.student_id)
        if stu is None:
            continue
        pct = round((float(att.total_score) / float(att.max_score)) * 100, 1) if float(att.max_score) > 0 else 0.0
        entries.append(
            ExamLeaderboardEntry(
                attempt_id=att.id,
                student_id=stu.id,
                student_name=stu.full_name,
                student_email=stu.email,
                batch_name=stu.batch_name,
                total_score=att.total_score,
                max_score=att.max_score,
                percentage=pct,
                tab_switch_count=att.tab_switch_count,
                status=att.status,
                submitted_at=att.submitted_at,
            )
        )
    return entries
