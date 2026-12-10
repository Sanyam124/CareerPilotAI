from typing import List, Optional
from pydantic import BaseModel, Field


class CandidateInfo(BaseModel):
    name: str = Field(description="Full name of the candidate")
    email: Optional[str] = Field(default=None, description="Email address if present")
    phone: Optional[str] = Field(default=None, description="Phone number if present")
    degree: Optional[str] = Field(default=None, description="Highest or current degree")
    university: Optional[str] = Field(default=None, description="University or college name")


class ExperienceItem(BaseModel):
    role: str = Field(description="Job or internship title")
    company: str = Field(description="Company or organization name")
    duration: Optional[str] = Field(default=None, description="Time period, e.g. Jun 2024 - Aug 2024")
    highlights: List[str] = Field(default_factory=list, description="Key responsibilities or achievements")


class ProjectItem(BaseModel):
    name: str = Field(description="Project title")
    description: str = Field(description="Brief summary of what the project does")
    highlights: List[str] = Field(
        default_factory=list,
        description="All bullet points or key details listed under this project",
    )
    technologies: List[str] = Field(default_factory=list, description="Tech stack used in the project")


class ResumeProfile(BaseModel):
    candidate: CandidateInfo
    summary: Optional[str] = Field(default=None, description="Short professional summary")
    skills: List[str] = Field(default_factory=list, description="Normalized list of technical skills")
    experience: List[ExperienceItem] = Field(default_factory=list)
    projects: List[ProjectItem] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
