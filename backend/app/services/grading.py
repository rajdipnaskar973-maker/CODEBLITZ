from collections import Counter
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.attempt import AttemptAnswer, ExamAttempt
from app.models.exam import BatchExamQuestion
from app.models.question import Question
from app.models.topic import Topic
from app.schemas.attempt import AnswerReviewOut, AnswerSubmission, AttemptResultOut


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def grade_and_finalize_attempt(
    db: Session,
    attempt: ExamAttempt,
    submissions: list[AnswerSubmission],
    auto_submitted: bool = False,
) -> AttemptResultOut:
    """Grade all submitted answers for an attempt, persist scores, and return detailed review."""
    sub_map = {s.question_id: s for s in submissions}

    # Determine expected questions for this attempt (preferring pre-assigned randomized questions)
    if attempt.answers:
        exam_marks_map: dict[int, int] = {}
        if attempt.exam_id is not None:
            links = list(
                db.scalars(
                    select(BatchExamQuestion).where(BatchExamQuestion.exam_id == attempt.exam_id)
                ).all()
            )
            exam_marks_map = {link.question_id: link.marks for link in links}
        questions_with_marks = []
        for ans in attempt.answers:
            q = db.get(Question, ans.question_id)
            if q is not None:
                questions_with_marks.append((q, exam_marks_map.get(q.id, q.marks)))
    elif attempt.exam_id is not None:
        links = list(
            db.scalars(
                select(BatchExamQuestion)
                .where(BatchExamQuestion.exam_id == attempt.exam_id)
                .order_by(BatchExamQuestion.order_index)
            ).all()
        )
        questions_with_marks = [(db.get(Question, link.question_id), link.marks) for link in links]
        questions_with_marks = [(q, m) for q, m in questions_with_marks if q is not None]
    else:
        q_ids = list(sub_map.keys())
        questions_with_marks = []
        for qid in q_ids:
            q = db.get(Question, qid)
            if q is not None:
                questions_with_marks.append((q, q.marks))

    # Clear any prior answers if re-grading
    for old_ans in list(attempt.answers):
        db.delete(old_ans)
    db.flush()

    total_score = Decimal("0.00")
    max_score = Decimal("0.00")
    wrong_topic_counts: Counter[str] = Counter()
    reviews: list[AnswerReviewOut] = []

    for question, q_marks in questions_with_marks:
        max_score += Decimal(str(q_marks))
        sub = sub_map.get(question.id)
        selected = sub.selected_option.strip() if sub and sub.selected_option else None
        submitted_code = sub.submitted_code if sub else None
        language = sub.language if sub else question.language

        is_correct = False
        if question.round_type in ("aptitude", "technical"):
            if selected is not None and selected.lower() == question.correct_answer.strip().lower():
                is_correct = True
        else:
            # Coding: non-empty solution different from unaltered starter code gets partial/full credit in practice
            # when Judge0 is not configured; exact test-case runner plugs in here.
            if submitted_code and submitted_code.strip() and submitted_code.strip() != (question.starter_code or "").strip():
                is_correct = True

        awarded = Decimal(str(q_marks)) if is_correct else Decimal("0.00")
        total_score += awarded

        if not is_correct:
            topic = db.get(Topic, question.topic_id)
            topic_name = topic.name if topic else question.round_type.title()
            wrong_topic_counts[topic_name] += 1

        db.add(
            AttemptAnswer(
                attempt_id=attempt.id,
                question_id=question.id,
                selected_option=selected,
                submitted_code=submitted_code,
                language=language,
                is_correct=is_correct,
                marks_awarded=awarded,
            )
        )

        reviews.append(
            AnswerReviewOut(
                question_id=question.id,
                prompt=question.prompt,
                round_type=question.round_type,
                selected_option=selected,
                submitted_code=submitted_code,
                correct_answer=question.correct_answer,
                explanation=question.explanation,
                is_correct=is_correct,
                marks_awarded=float(awarded),
                max_marks=q_marks,
            )
        )

    # Calculate previous attempt percentage for delta
    prev_attempt = db.scalar(
        select(ExamAttempt)
        .where(
            ExamAttempt.student_id == attempt.student_id,
            ExamAttempt.id != attempt.id,
            ExamAttempt.status.in_(["submitted", "auto_submitted"]),
        )
        .order_by(ExamAttempt.submitted_at.desc())
    )

    attempt.total_score = total_score
    attempt.max_score = max_score if max_score > 0 else Decimal("1.00")
    attempt.submitted_at = datetime.now(timezone.utc)
    attempt.status = "auto_submitted" if auto_submitted else "submitted"
    db.commit()
    db.refresh(attempt)

    pct = round((float(attempt.total_score) / float(attempt.max_score)) * 100, 1) if float(attempt.max_score) > 0 else 0.0
    delta: float | None = None
    if prev_attempt is not None and float(prev_attempt.max_score) > 0:
        prev_pct = (float(prev_attempt.total_score) / float(prev_attempt.max_score)) * 100
        delta = round(pct - prev_pct, 1)

    weakest_topic = wrong_topic_counts.most_common(1)[0][0] if wrong_topic_counts else None
    if weakest_topic:
        ai_summary = (
            f"You scored {pct}% ({float(attempt.total_score):g}/{float(attempt.max_score):g}). "
            f"Your primary improvement area is {weakest_topic} — review the step-by-step explanations below before your next attempt."
        )
    else:
        ai_summary = f"Strong performance! You scored {pct}% with zero missed topics in this round."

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
        delta_vs_previous=delta,
        tab_switch_count=attempt.tab_switch_count,
        weakest_topic=weakest_topic,
        ai_summary=ai_summary,
        answers=reviews,
    )
