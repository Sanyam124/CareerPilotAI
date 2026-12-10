from typing import List
from pydantic import BaseModel, Field


class BulletSuggestion(BaseModel):
    original: str = Field(description="Original resume bullet point")
    suggested: str = Field(description="Improved, role-tailored bullet point")
    reason: str = Field(description="Why this improvement helps for the target role")
    requires_user_approval: bool = Field(
        description="Human-in-the-loop approval flag (always true)"
    )


class ResumeOptimizationReport(BaseModel):
    tailored_summary: str = Field(
        description="Role-specific professional summary grounded in real skills"
    )
    cover_letter: str = Field(
        description="Concise, role-tailored cover letter grounded in the candidate's real projects and skills"
    )
    general_tips: List[str] = Field(
        description="Whole-resume optimization tips (keywords, structure, missing sections)"
    )
    suggestions: List[BulletSuggestion]
