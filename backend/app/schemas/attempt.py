from datetime import datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class PracticeStartRequest(BaseModel):
    round_type: Literal["aptitude", "technical", "coding"]
    topic_id: int | None = None
    language: Literal["c", "cpp", "java", "python"] | None = None
    limit: int = Field(default=10, ge=1, le=50)


class AnswerSubmission(BaseModel):
    question_id: int
    selected_option: str | None = None
    submitted_code: str | None = None
    language: str | None = None


class AttemptSubmitRequest(BaseModel):
    answers: list[AnswerSubmission] = Field(default_factory=list)


class AttemptQuestionOut(BaseModel):
    id: int
    topic_id: int
    round_type: str
    language: str | None = None
    difficulty: str
    prompt: str
    options_json: list[str] | dict | None = None
    starter_code: str | None = None
    marks: int


class AttemptStartResponse(BaseModel):
    attempt_id: int
    exam_id: int | None = None
    title: str
    round_type: str
    started_at: datetime
    duration_minutes: int
    expires_at: datetime
    max_tab_switches: int
    tab_switch_count: int
    questions: list[AttemptQuestionOut]


class TabSwitchResponse(BaseModel):
    attempt_id: int
    tab_switch_count: int
    max_tab_switches: int
    auto_submitted: bool
    status: str


class AnswerReviewOut(BaseModel):
    question_id: int
    prompt: str
    round_type: str
    selected_option: str | None = None
    submitted_code: str | None = None
    correct_answer: str
    explanation: str | None = None
    is_correct: bool
    marks_awarded: float
    max_marks: int


class AttemptResultOut(BaseModel):
    attempt_id: int
    exam_id: int | None = None
    round_type: str
    status: str
    started_at: datetime
    submitted_at: datetime | None = None
    total_score: float
    max_score: float
    percentage: float
    delta_vs_previous: float | None = None
    tab_switch_count: int
    weakest_topic: str | None = None
    ai_summary: str
    answers: list[AnswerReviewOut]


class BatchExamResolveOut(BaseModel):
    id: int
    title: str
    description: str | None = None
    join_code: str
    share_token: str
    duration_minutes: int
    starts_at: datetime
    ends_at: datetime
    max_tab_switches: int
    is_active: bool
    question_count: int
    teacher_name: str


class StudentStatsOut(BaseModel):
    total_exams: int
    average_percentage: float
    best_round: str | None = None
    latest_delta: float | None = None
    total_marks_earned: float


class ProgressPointOut(BaseModel):
    attempt_id: int
    label: str
    round_type: str
    percentage: float
    delta: float | None = None
    submitted_at: datetime


class CodeRunRequest(BaseModel):
    language: Literal["c", "cpp", "java", "python"]
    source_code: str
    stdin: str = ""


class CodeRunResponse(BaseModel):
    status: str
    stdout: str
    stderr: str
    execution_mode: str


class ExamLeaderboardEntry(BaseModel):
    attempt_id: int
    student_id: int
    student_name: str
    student_email: str
    batch_name: str | None = None
    total_score: Decimal
    max_score: Decimal
    percentage: float
    tab_switch_count: int
    status: str
    submitted_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
