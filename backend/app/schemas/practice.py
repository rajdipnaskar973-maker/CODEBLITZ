from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class TopicOut(BaseModel):
    id: int
    round_type: Literal["aptitude", "technical", "coding"]
    name: str
    description: str | None = None

    model_config = ConfigDict(from_attributes=True)


class QuestionCreate(BaseModel):
    topic_id: int
    round_type: Literal["aptitude", "technical", "coding"]
    language: Literal["c", "cpp", "java", "python"] | None = None
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    prompt: str = Field(..., min_length=5)
    options_json: list[str] | dict[str, Any] | None = None
    correct_answer: str = Field(..., min_length=1)
    starter_code: str | None = None
    test_cases_json: list[dict[str, Any]] | None = None
    explanation: str | None = None
    marks: int = Field(default=1, ge=1, le=100)


class QuestionStudentOut(BaseModel):
    id: int
    topic_id: int
    round_type: Literal["aptitude", "technical", "coding"]
    language: Literal["c", "cpp", "java", "python"] | None = None
    difficulty: Literal["easy", "medium", "hard"]
    prompt: str
    options_json: list[str] | dict[str, Any] | None = None
    starter_code: str | None = None
    marks: int

    model_config = ConfigDict(from_attributes=True)


class QuestionTeacherOut(QuestionStudentOut):
    created_by: int | None = None
    correct_answer: str
    test_cases_json: list[dict[str, Any]] | None = None
    explanation: str | None = None
