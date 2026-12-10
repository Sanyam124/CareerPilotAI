from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class JobProfile(BaseModel):
    role: str = Field(description="Job title or role name")
    company: Optional[str] = Field(default=None, description="Company name if mentioned")
    required_skills: List[str] = Field(
        default_factory=list, description="Must-have technical skills"
    )
    preferred_skills: List[str] = Field(
        default_factory=list, description="Nice-to-have or preferred skills"
    )
    responsibilities: List[str] = Field(
        default_factory=list, description="Key job responsibilities"
    )


class SkillMatchDetail(BaseModel):
    skill: str
    importance: Literal["required", "preferred"]
    status: Literal["exact_match", "semantic_match", "missing"]
    matched_with: Optional[str] = None
    similarity: float = 0.0


class MatchReport(BaseModel):
    role: str
    match_score: float = Field(description="Weighted match percentage from 0 to 100")
    matched_skills: List[SkillMatchDetail]
    missing_skills: List[SkillMatchDetail]
    recommendation: str
