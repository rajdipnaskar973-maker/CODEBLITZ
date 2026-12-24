from datetime import datetime, timedelta, timezone
import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app
from app.models import Question, Topic


@pytest.fixture()
def client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    test_engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    # Seed one topic for question/exam tests
    db = TestingSessionLocal()
    db.add(Topic(round_type="aptitude", name="Probability", description="Basic probability"))
    db.commit()
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    test_engine.dispose()
    os.remove(db_path)


def test_health(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_auth_and_role_flow(client: TestClient):
    # Register student
    stu_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Student",
            "email": "stu@example.com",
            "password": "Password123",
            "role": "student",
            "batch_name": "B1",
        },
    )
    assert stu_res.status_code == 201
    stu_token = stu_res.json()["access_token"]
    assert stu_res.json()["user"]["role"] == "student"

    # Student cannot access teacher endpoint
    forbidden = client.post(
        "/api/teacher/questions",
        headers={"Authorization": f"Bearer {stu_token}"},
        json={
            "topic_id": 1,
            "round_type": "aptitude",
            "prompt": "What is 2+2?",
            "options_json": ["3", "4"],
            "correct_answer": "4",
        },
    )
    assert forbidden.status_code == 403

    # Register teacher
    tea_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Teacher",
            "email": "tea@example.com",
            "password": "Password123",
            "role": "teacher",
        },
    )
    assert tea_res.status_code == 201
    tea_token = tea_res.json()["access_token"]

    # Teacher creates question
    q_res = client.post(
        "/api/teacher/questions",
        headers={"Authorization": f"Bearer {tea_token}"},
        json={
            "topic_id": 1,
            "round_type": "aptitude",
            "difficulty": "easy",
            "prompt": "What is the probability of getting heads on a fair coin?",
            "options_json": ["1/2", "1/4", "1/3", "1"],
            "correct_answer": "1/2",
            "marks": 2,
        },
    )
    assert q_res.status_code == 201
    q_id = q_res.json()["id"]

    # Student fetches topics and questions (correct_answer should be omitted)
    topics_res = client.get("/api/topics?round_type=aptitude", headers={"Authorization": f"Bearer {stu_token}"})
    assert topics_res.status_code == 200
    assert len(topics_res.json()) == 1

    qs_res = client.get("/api/questions?topic_id=1", headers={"Authorization": f"Bearer {stu_token}"})
    assert qs_res.status_code == 200
    assert len(qs_res.json()) == 1
    assert "correct_answer" not in qs_res.json()[0]

    # Teacher creates batch exam
    now = datetime.now(timezone.utc)
    exam_res = client.post(
        "/api/teacher/exams",
        headers={"Authorization": f"Bearer {tea_token}"},
        json={
            "title": "Aptitude Screening 1",
            "duration_minutes": 30,
            "starts_at": now.isoformat(),
            "ends_at": (now + timedelta(hours=2)).isoformat(),
            "max_tab_switches": 3,
            "questions": [{"question_id": q_id, "order_index": 0, "marks": 2}],
        },
    )
    assert exam_res.status_code == 201
    exam_data = exam_res.json()
    assert exam_data["join_code"].startswith("BATCH-")
    assert len(exam_data["share_token"]) > 10

    # Teacher lists their exams
    list_res = client.get("/api/teacher/exams", headers={"Authorization": f"Bearer {tea_token}"})
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1


def test_per_student_randomization_and_grading(client: TestClient):
    # Register teacher and seed 15 aptitude questions
    tea_res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Prof Seed",
            "email": "prof@example.com",
            "password": "Password123",
            "role": "teacher",
        },
    )
    tea_token = tea_res.json()["access_token"]

    q_ids = []
    for i in range(15):
        r = client.post(
            "/api/teacher/questions",
            headers={"Authorization": f"Bearer {tea_token}"},
            json={
                "topic_id": 1,
                "round_type": "aptitude",
                "difficulty": "easy",
                "prompt": f"What is {i} + 1?",
                "options_json": [str(i), str(i + 1), str(i + 2), str(i + 3)],
                "correct_answer": str(i + 1),
                "marks": 1,
            },
        )
        assert r.status_code == 201
        q_ids.append(r.json()["id"])

    # Create batch exam with 15 questions (each student gets randomized 10)
    now = datetime.now(timezone.utc)
    exam_res = client.post(
        "/api/teacher/exams",
        headers={"Authorization": f"Bearer {tea_token}"},
        json={
            "title": "Randomized Batch Exam",
            "duration_minutes": 30,
            "starts_at": (now - timedelta(minutes=5)).isoformat(),
            "ends_at": (now + timedelta(hours=2)).isoformat(),
            "max_tab_switches": 3,
            "questions": [{"question_id": qid, "order_index": idx, "marks": 1} for idx, qid in enumerate(q_ids)],
        },
    )
    assert exam_res.status_code == 201
    exam_id = exam_res.json()["id"]

    # Two different students start the same batch exam
    s1 = client.post(
        "/api/auth/register",
        json={"full_name": "Student One", "email": "s1@example.com", "password": "Password123", "role": "student"},
    ).json()["access_token"]
    s2 = client.post(
        "/api/auth/register",
        json={"full_name": "Student Two", "email": "s2@example.com", "password": "Password123", "role": "student"},
    ).json()["access_token"]

    a1 = client.post(f"/api/batch-exams/{exam_id}/start", headers={"Authorization": f"Bearer {s1}"}).json()
    a2 = client.post(f"/api/batch-exams/{exam_id}/start", headers={"Authorization": f"Bearer {s2}"}).json()

    ids1 = [q["id"] for q in a1["questions"]]
    ids2 = [q["id"] for q in a2["questions"]]
    assert len(ids1) == 10
    assert len(ids2) == 10
    assert ids1 != ids2

    # Student 1 submits answers and stats persist
    sub_res = client.post(
        f"/api/attempts/{a1['attempt_id']}/submit",
        headers={"Authorization": f"Bearer {s1}"},
        json={"answers": []},
    )
    assert sub_res.status_code == 200
    assert sub_res.json()["max_score"] == 10.0

    stats_res = client.get("/api/student/stats", headers={"Authorization": f"Bearer {s1}"})
    assert stats_res.status_code == 200
    assert stats_res.json()["total_exams"] == 1
