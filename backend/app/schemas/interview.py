from typing import List
from pydantic import BaseModel, Field


class InterviewQuestionSet(BaseModel):
    role: str = Field(description="Target job role")
    questions: List[str] = Field(description="List of tailored interview questions")


class AnswerEvaluation(BaseModel):
    score: int = Field(description="Score out of 10 based on the rubric")
    strengths: List[str] = Field(description="What the candidate answered well")
    improvements: List[str] = Field(description="What was missing or could be improved")
    ideal_answer_summary: str = Field(description="Concise summary of a strong answer")


class LearningDayTask(BaseModel):
    day: int = Field(description="Day number, starting from 1")
    topic: str = Field(description="Skill or topic to study")
    task: str = Field(description="Practical hands-on task for that day")


class LearningRoadmap(BaseModel):
    target_role: str = Field(description="Target job role")
    plan: List[LearningDayTask] = Field(description="Day-by-day structured learning plan")
