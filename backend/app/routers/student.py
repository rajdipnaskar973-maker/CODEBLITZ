from collections import defaultdict
from datetime import timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.attempt import ExamAttempt
from app.models.user import User
from app.schemas.attempt import ProgressPointOut, StudentStatsOut

router = APIRouter(prefix="/api/student", tags=["Analytics"])


@router.get("/stats", response_model=StudentStatsOut)
def get_student_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return total exams, average percentage, best round, and latest trend delta."""
    attempts = list(
        db.scalars(
            select(ExamAttempt)
            .where(
                ExamAttempt.student_id == current_user.id,
                ExamAttempt.status.in_(["submitted", "auto_submitted"]),
            )
            .order_by(ExamAttempt.submitted_at.asc())
        ).all()
    )

    if not attempts:
        return StudentStatsOut(
            total_exams=0,
            average_percentage=0.0,
            best_round=None,
            latest_delta=None,
            total_marks_earned=0.0,
        )

    percentages: list[float] = []
    by_round: dict[str, list[float]] = defaultdict(list)
    total_marks = 0.0

    for att in attempts:
        total_marks += float(att.total_score)
        pct = (float(att.total_score) / float(att.max_score)) * 100 if float(att.max_score) > 0 else 0.0
        percentages.append(pct)
        by_round[att.round_type].append(pct)

    best_round = max(by_round.items(), key=lambda kv: sum(kv[1]) / len(kv[1]))[0]
    latest_delta = round(percentages[-1] - percentages[-2], 1) if len(percentages) >= 2 else None

    return StudentStatsOut(
        total_exams=len(attempts),
        average_percentage=round(sum(percentages) / len(percentages), 1),
        best_round=best_round,
        latest_delta=latest_delta,
        total_marks_earned=round(total_marks, 1),
    )


@router.get("/progress-graph", response_model=list[ProgressPointOut])
def get_progress_graph(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return chronological attempt percentages and deltas for the student progress chart."""
    attempts = list(
        db.scalars(
            select(ExamAttempt)
            .where(
                ExamAttempt.student_id == current_user.id,
                ExamAttempt.status.in_(["submitted", "auto_submitted"]),
            )
            .order_by(ExamAttempt.submitted_at.asc())
        ).all()
    )

    points: list[ProgressPointOut] = []
    prev_pct: float | None = None
    for idx, att in enumerate(attempts, start=1):
        pct = round((float(att.total_score) / float(att.max_score)) * 100, 1) if float(att.max_score) > 0 else 0.0
        delta = round(pct - prev_pct, 1) if prev_pct is not None else None
        prev_pct = pct
        sub_at = att.submitted_at or att.started_at
        if sub_at.tzinfo is None:
            sub_at = sub_at.replace(tzinfo=timezone.utc)
        points.append(
            ProgressPointOut(
                attempt_id=att.id,
                label=f"#{idx}",
                round_type=att.round_type,
                percentage=pct,
                delta=delta,
                submitted_at=sub_at,
            )
        )
    return points
