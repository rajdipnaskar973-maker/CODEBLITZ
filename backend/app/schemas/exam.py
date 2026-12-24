from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ExamQuestionInput(BaseModel):
    question_id: int
    order_index: int = Field(default=0, ge=0)
    marks: int = Field(default=1, ge=1, le=100)


class BatchExamCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    description: str | None = None
    duration_minutes: int = Field(default=30, ge=1, le=300)
    starts_at: datetime
    ends_at: datetime
    max_tab_switches: int = Field(default=3, ge=0, le=20)
    questions: list[ExamQuestionInput] = Field(default_factory=list)


class BatchExamOut(BaseModel):
    id: int
    teacher_id: int
    title: str
    description: str | None = None
    join_code: str
    share_token: str
    duration_minutes: int
    starts_at: datetime
    ends_at: datetime
    max_tab_switches: int
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
