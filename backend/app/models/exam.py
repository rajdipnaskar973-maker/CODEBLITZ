from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class BatchExam(Base):
    """Teacher-scheduled batch exam with shareable join code and token."""

    __tablename__ = "batch_exams"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    teacher_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    join_code: Mapped[str] = mapped_column(String(12), unique=True, index=True, nullable=False)
    share_token: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    max_tab_switches: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    teacher = relationship("User", back_populates="created_exams")
    exam_questions = relationship(
        "BatchExamQuestion",
        back_populates="exam",
        cascade="all, delete-orphan",
        order_by="BatchExamQuestion.order_index",
    )
    attempts = relationship("ExamAttempt", back_populates="exam")


class BatchExamQuestion(Base):
    """Junction table linking batch exams to ordered questions with custom marks."""

    __tablename__ = "batch_exam_questions"

    exam_id: Mapped[int] = mapped_column(ForeignKey("batch_exams.id", ondelete="CASCADE"), primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), primary_key=True)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    marks: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    exam = relationship("BatchExam", back_populates="exam_questions")
    question = relationship("Question", back_populates="batch_exam_links")
