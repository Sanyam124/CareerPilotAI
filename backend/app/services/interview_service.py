import os
from typing import List
from google import genai
from google.genai import types

from app.schemas.interview import (
    AnswerEvaluation,
    InterviewQuestionSet,
    LearningRoadmap,
)


def _get_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key == "your_gemini_api_key_here":
        raise ValueError("GEMINI_API_KEY is not configured in backend/.env.")
    return genai.Client(api_key=api_key)


def generate_interview_questions(
    role: str,
    interview_type: str,
    difficulty: str,
    skills: List[str],
    num_questions: int = 5,
) -> InterviewQuestionSet:
    """Generate personalized technical or HR interview questions."""
    client = _get_client()
    prompt = (
        f"Role: {role}\n"
        f"Interview Type: {interview_type}\n"
        f"Difficulty: {difficulty}\n"
        f"Candidate Skills: {', '.join(skills)}\n"
        f"Generate {num_questions} clear, realistic interview questions."
    )
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction="You are a senior technical interviewer. Ask practical, role-specific questions.",
            response_mime_type="application/json",
            response_schema=InterviewQuestionSet,
            temperature=0.4,
        ),
    )
    return InterviewQuestionSet.model_validate_json(response.text)


def evaluate_interview_answer(
    role: str, question: str, answer: str
) -> AnswerEvaluation:
    """Evaluate a candidate's answer using a structured rubric."""
    client = _get_client()
    prompt = (
        f"Role: {role}\n"
        f"Question: {question}\n"
        f"Candidate Answer: {answer}\n\n"
        "Evaluate the answer on a 1-10 scale based on technical accuracy, "
        "clarity, and practical depth."
    )
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction="You are a fair, constructive technical interviewer. Grade strictly using the rubric.",
            response_mime_type="application/json",
            response_schema=AnswerEvaluation,
            temperature=0.2,
        ),
    )
    return AnswerEvaluation.model_validate_json(response.text)


def generate_learning_roadmap(
    role: str, missing_skills: List[str], days: int = 5
) -> LearningRoadmap:
    """Convert missing skills into a day-by-day structured learning plan."""
    client = _get_client()
    prompt = (
        f"Target Role: {role}\n"
        f"Missing Skills: {', '.join(missing_skills)}\n"
        f"Create a practical {days}-day learning roadmap with hands-on tasks."
    )
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction="You are a senior engineering mentor creating an actionable study plan.",
            response_mime_type="application/json",
            response_schema=LearningRoadmap,
            temperature=0.3,
        ),
    )
    return LearningRoadmap.model_validate_json(response.text)
