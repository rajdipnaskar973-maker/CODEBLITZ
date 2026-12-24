from typing import Any
from sqlalchemy import Enum as SAEnum, ForeignKey, Integer, JSON, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Question(Base):
    """MCQ or coding problem belonging to a topic and optionally created by a teacher."""

    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    round_type: Mapped[str] = mapped_column(
        SAEnum("aptitude", "technical", "coding", name="question_round_type", native_enum=False, length=16),
        nullable=False,
        index=True,
    )
    language: Mapped[str | None] = mapped_column(
        SAEnum("c", "cpp", "java", "python", name="code_language", native_enum=False, length=16),
        nullable=True,
        index=True,
    )
    difficulty: Mapped[str] = mapped_column(
        SAEnum("easy", "medium", "hard", name="question_difficulty", native_enum=False, length=16),
        nullable=False,
        default="medium",
    )
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    options_json: Mapped[list[str] | dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    correct_answer: Mapped[str] = mapped_column(Text, nullable=False)
    starter_code: Mapped[str | None] = mapped_column(Text, nullable=True)
    test_cases_json: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)
    explanation: Mapped[str | None] = mapped_column(Text, nullable=True)
    marks: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    topic = relationship("Topic", back_populates="questions")
    creator = relationship("User", back_populates="created_questions")
    batch_exam_links = relationship("BatchExamQuestion", back_populates="question")
