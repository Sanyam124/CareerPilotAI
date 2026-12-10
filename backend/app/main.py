import json
from typing import List, Optional
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai.career_graph import career_workflow
from app.database import Base, engine, get_db
from app.models.db_models import Application, SavedResume, User
from app.schemas.interview import (
    AnswerEvaluation,
    InterviewQuestionSet,
    LearningRoadmap,
)
from app.schemas.job import JobProfile, MatchReport
from app.schemas.resume import ResumeProfile
from app.security.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.services.interview_service import (
    evaluate_interview_answer,
    generate_interview_questions,
    generate_learning_roadmap,
)
from app.services.job_matcher import analyze_job_description, compute_hybrid_match
from app.services.resume_analyzer import analyze_resume_text, extract_text_from_pdf

load_dotenv()
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CareerPilot AI API",
    description="Backend API for CareerPilot AI",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://new-career-pilot-ai.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.api_route("/health", methods=["GET", "HEAD"])
def health_check():
    """Simple health check endpoint to verify the backend is running."""
    return {"status": "ok", "service": "CareerPilot AI Backend"}


@app.post("/api/resumes/analyze", response_model=ResumeProfile)
async def analyze_resume(file: UploadFile = File(...)):
    """Upload a PDF resume, extract text, and return a structured ResumeProfile."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    file_bytes = await file.read()
    if len(file_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="PDF file must be under 5 MB.")

    raw_text = extract_text_from_pdf(file_bytes)
    if not raw_text:
        raise HTTPException(
            status_code=400,
            detail="Could not extract text from PDF. Ensure it is not a scanned image.",
        )

    try:
        profile = analyze_resume_text(raw_text)
        return profile
    except ValueError as err:
        raise HTTPException(status_code=500, detail=str(err))
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {err}")


class JobAnalyzeRequest(BaseModel):
    description: str


class MatchRequest(BaseModel):
    candidate_skills: List[str]
    job_description: str


@app.post("/api/jobs/analyze", response_model=JobProfile)
def analyze_job(payload: JobAnalyzeRequest):
    """Extract structured requirements from a job description."""
    if not payload.description.strip():
        raise HTTPException(status_code=400, detail="Job description cannot be empty.")
    try:
        return analyze_job_description(payload.description)
    except ValueError as err:
        raise HTTPException(status_code=500, detail=str(err))
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Job analysis failed: {err}")


@app.post("/api/matching/analyze", response_model=MatchReport)
def match_candidate_to_job(payload: MatchRequest):
    """Run the Hybrid Matching Engine (Exact + Semantic Embeddings + Weighted Score)."""
    if not payload.job_description.strip():
        raise HTTPException(status_code=400, detail="Job description cannot be empty.")
    try:
        job_profile = analyze_job_description(payload.job_description)
        return compute_hybrid_match(payload.candidate_skills, job_profile)
    except ValueError as err:
        raise HTTPException(status_code=500, detail=str(err))
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Matching failed: {err}")


class OptimizeRequest(BaseModel):
    candidate_skills: List[str]
    resume_context: str
    job_description: str


@app.post("/api/resumes/optimize")
def optimize_resume(payload: OptimizeRequest):
    """Run the LangGraph multi-agent workflow: Job Agent -> Matching Agent -> Optimizer Agent."""
    if not payload.job_description.strip() or not payload.resume_context.strip():
        raise HTTPException(
            status_code=400,
            detail="Provide both resume_context and job_description.",
        )
    try:
        result = career_workflow.invoke(
            {
                "candidate_skills": payload.candidate_skills,
                "resume_context": payload.resume_context,
                "job_description": payload.job_description,
                "job_profile": None,
                "match_report": None,
                "optimization": None,
                "workflow_trace": [],
            }
        )
        return {
            "match_report": result["match_report"],
            "optimization": result["optimization"],
            "workflow_trace": result["workflow_trace"],
        }
    except ValueError as err:
        raise HTTPException(status_code=500, detail=str(err))
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Optimization failed: {err}")


class InterviewStartRequest(BaseModel):
    role: str
    interview_type: str = "Technical"
    difficulty: str = "Intermediate"
    skills: List[str] = []
    num_questions: int = 5


class InterviewAnswerRequest(BaseModel):
    role: str
    question: str
    answer: str


class RoadmapRequest(BaseModel):
    role: str
    missing_skills: List[str]
    days: int = 5


@app.post("/api/interviews/start", response_model=InterviewQuestionSet)
def start_interview(payload: InterviewStartRequest):
    try:
        return generate_interview_questions(
            payload.role,
            payload.interview_type,
            payload.difficulty,
            payload.skills,
            payload.num_questions,
        )
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Interview start failed: {err}")


@app.post("/api/interviews/answer", response_model=AnswerEvaluation)
def submit_interview_answer(payload: InterviewAnswerRequest):
    try:
        return evaluate_interview_answer(
            payload.role, payload.question, payload.answer
        )
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {err}")


@app.post("/api/roadmap", response_model=LearningRoadmap)
def create_roadmap(payload: RoadmapRequest):
    try:
        return generate_learning_roadmap(
            payload.role, payload.missing_skills, payload.days
        )
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Roadmap generation failed: {err}")


# --- Auth & User Persistence Endpoints ---


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


@app.post("/api/auth/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id)
    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email}}


@app.post("/api/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user.id)
    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email}}


@app.get("/api/auth/me")
def get_me(user: User = Depends(get_current_user)):
    return {"id": user.id, "name": user.name, "email": user.email}


@app.get("/api/user/resume")
def get_saved_resume(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rec = db.query(SavedResume).filter(SavedResume.user_id == user.id).first()
    return {"resume": json.loads(rec.profile_json) if rec else None}


@app.put("/api/user/resume")
def save_user_resume(
    profile: ResumeProfile,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = db.query(SavedResume).filter(SavedResume.user_id == user.id).first()
    data_str = profile.model_dump_json()
    if rec:
        rec.profile_json = data_str
    else:
        rec = SavedResume(user_id=user.id, profile_json=data_str)
        db.add(rec)
    db.commit()
    return {"status": "saved"}


@app.delete("/api/user/resume")
def delete_saved_resume(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(SavedResume).filter(SavedResume.user_id == user.id).delete()
    db.commit()
    return {"status": "deleted"}


class AppCreateRequest(BaseModel):
    company: str
    role: str
    status: str = "Interested"
    match_score: Optional[float] = None


class AppUpdateRequest(BaseModel):
    status: str


@app.get("/api/user/applications")
def list_user_applications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(Application)
        .filter(Application.user_id == user.id)
        .order_by(Application.id.desc())
        .all()
    )
    return [
        {
            "id": str(r.id),
            "company": r.company,
            "role": r.role,
            "status": r.status,
            "matchScore": r.match_score,
            "createdAt": r.created_at.strftime("%Y-%m-%d") if r.created_at else "",
        }
        for r in rows
    ]


@app.post("/api/user/applications")
def create_user_application(
    payload: AppCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = Application(
        user_id=user.id,
        company=payload.company,
        role=payload.role,
        status=payload.status,
        match_score=payload.match_score,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": str(row.id),
        "company": row.company,
        "role": row.role,
        "status": row.status,
        "matchScore": row.match_score,
        "createdAt": row.created_at.strftime("%Y-%m-%d") if row.created_at else "",
    }


@app.patch("/api/user/applications/{app_id}")
def update_user_application(
    app_id: int,
    payload: AppUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(Application)
        .filter(Application.id == app_id, Application.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Application not found")
    row.status = payload.status
    db.commit()
    return {"status": "updated"}


@app.delete("/api/user/applications/{app_id}")
def delete_user_application(
    app_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    deleted = (
        db.query(Application)
        .filter(Application.id == app_id, Application.user_id == user.id)
        .delete()
    )
    if not deleted:
        raise HTTPException(status_code=404, detail="Application not found")
    db.commit()
    return {"status": "deleted"}
