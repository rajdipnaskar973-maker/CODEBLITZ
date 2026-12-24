from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import Base, engine
from app.models import (  # noqa: F401 - ensure all tables register with Base.metadata
    AttemptAnswer,
    BatchExam,
    BatchExamQuestion,
    ExamAttempt,
    Question,
    Topic,
    User,
)
from app.routers import attempts, auth, batch_exams, code_run, questions, student, teacher, topics

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=f"{settings.APP_NAME} API",
    description="Interview & Batch Exam Prep Portal Backend",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(topics.router)
app.include_router(questions.router)
app.include_router(teacher.router)
app.include_router(batch_exams.router)
app.include_router(attempts.router)
app.include_router(student.router)
app.include_router(code_run.router)


@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}
