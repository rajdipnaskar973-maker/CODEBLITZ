"""Idempotent database seed script for CodeBlitz local development."""

from sqlalchemy import select

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import Question, Topic, User


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Demo Users
        teacher = db.scalar(select(User).where(User.email == "teacher@codeblitz.dev"))
        if teacher is None:
            teacher = User(
                full_name="Prof. Aarav Sharma",
                email="teacher@codeblitz.dev",
                password_hash=hash_password("Teacher@123"),
                role="teacher",
            )
            db.add(teacher)
            db.flush()

        student = db.scalar(select(User).where(User.email == "student@codeblitz.dev"))
        if student is None:
            student = User(
                full_name="Riya Verma",
                email="student@codeblitz.dev",
                password_hash=hash_password("Student@123"),
                role="student",
                batch_name="CS-2026-A",
            )
            db.add(student)
            db.flush()

        # 2. Topics
        topic_defs = [
            ("aptitude", "Probability & Combinatorics", "Permutations, combinations, and conditional probability."),
            ("aptitude", "Time, Speed & Work", "Relative speed, pipes & cisterns, and work-rate problems."),
            ("technical", "DBMS & SQL", "Normalization, transactions, ACID properties, and indexing."),
            ("technical", "Operating Systems", "Processes, threads, deadlocks, and virtual memory."),
            ("coding", "Arrays & Hashing", "Two pointers, prefix sums, and hash map patterns."),
            ("coding", "Strings & Recursion", "Sliding window, palindromes, and backtracking basics."),
        ]

        topics_by_name: dict[str, Topic] = {}
        for round_type, name, description in topic_defs:
            topic = db.scalar(select(Topic).where(Topic.name == name, Topic.round_type == round_type))
            if topic is None:
                topic = Topic(round_type=round_type, name=name, description=description)
                db.add(topic)
                db.flush()
            topics_by_name[name] = topic

        # 3. Sample Questions (only seed if table is empty)
        if db.scalar(select(Question.id)) is None:
            sample_questions = [
                Question(
                    topic_id=topics_by_name["Probability & Combinatorics"].id,
                    created_by=teacher.id,
                    round_type="aptitude",
                    difficulty="easy",
                    prompt="Two fair six-sided dice are rolled. What is the probability that the sum is 9?",
                    options_json=["1/9", "1/6", "1/12", "4/9"],
                    correct_answer="1/9",
                    explanation="Favorable outcomes are (3,6), (4,5), (5,4), (6,3) = 4 out of 36 = 1/9.",
                    marks=1,
                ),
                Question(
                    topic_id=topics_by_name["DBMS & SQL"].id,
                    created_by=teacher.id,
                    round_type="technical",
                    difficulty="medium",
                    prompt="Which normal form eliminates transitive functional dependencies of non-key attributes on a candidate key?",
                    options_json=["1NF", "2NF", "3NF", "BCNF"],
                    correct_answer="3NF",
                    explanation="Third Normal Form (3NF) removes transitive dependencies between non-prime attributes and candidate keys.",
                    marks=1,
                ),
                Question(
                    topic_id=topics_by_name["Arrays & Hashing"].id,
                    created_by=teacher.id,
                    round_type="coding",
                    language="python",
                    difficulty="easy",
                    prompt="Given an integer array nums and an integer target, return indices of the two numbers such that they add up to target.",
                    correct_answer="Use a hash map storing value -> index in O(n) time.",
                    starter_code="def two_sum(nums: list[int], target: int) -> list[int]:\n    pass\n",
                    test_cases_json=[
                        {"input": {"nums": [2, 7, 11, 15], "target": 9}, "output": [0, 1]},
                        {"input": {"nums": [3, 2, 4], "target": 6}, "output": [1, 2]},
                    ],
                    explanation="Store seen values in a dictionary and check if (target - num) already exists.",
                    marks=5,
                ),
                Question(
                    topic_id=topics_by_name["Arrays & Hashing"].id,
                    created_by=teacher.id,
                    round_type="coding",
                    language="cpp",
                    difficulty="easy",
                    prompt="Find the maximum subarray sum in a given integer array (Kadane's Algorithm).",
                    correct_answer="Maintain current_sum = max(x, current_sum + x) and best_sum.",
                    starter_code="#include <vector>\nusing namespace std;\n\nint maxSubArray(vector<int>& nums) {\n    return 0;\n}\n",
                    test_cases_json=[
                        {"input": {"nums": [-2, 1, -3, 4, -1, 2, 1, -5, 4]}, "output": 6},
                    ],
                    explanation="Kadane's algorithm computes the maximum subarray ending at each index in O(n) time.",
                    marks=5,
                ),
            ]
            db.add_all(sample_questions)

        db.commit()
        print("Seeded CodeBlitz database successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
