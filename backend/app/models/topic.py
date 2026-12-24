from sqlalchemy import Enum as SAEnum, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Topic(Base):
    """Preparation topic grouped by round_type (aptitude, technical, coding)."""

    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    round_type: Mapped[str] = mapped_column(
        SAEnum("aptitude", "technical", "coding", name="topic_round_type", native_enum=False, length=16),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    questions = relationship("Question", back_populates="topic", cascade="all, delete-orphan")
