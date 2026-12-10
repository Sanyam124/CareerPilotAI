# CareerPilot AI

**Autonomous AI-Powered Career Intelligence & Job Preparation Platform**

CareerPilot AI is a full-stack, multi-agent AI platform that helps job seekers analyze resumes, decode job descriptions, compute explainable hybrid skill-match scores, optimize resumes & cover letters with human-in-the-loop approval, practice mock interviews, generate personalized learning roadmaps, and track applications.

---

## Key Features

1. **AI Resume Analyzer (`POST /api/resumes/analyze`)**
   - Deterministic PDF text extraction (`pypdf`) paired with Gemini Structured Outputs (`google-genai`) and Pydantic validation.
   - Prompt-injection-safe system instructions + inline skill editing.
2. **Job Description Intelligence & Hybrid Matching Engine (`POST /api/matching/analyze`)**
   - Combines **exact normalized matching**, **semantic similarity** (`gemini-embedding-001` + cosine similarity), and **weighted scoring** (required = 2x, preferred = 1x).
   - Visual SVG match gauge, skill-gap breakdown, and 1-click **Save to Tracker**.
3. **LangGraph Multi-Agent Resume Optimizer & Cover Letter (`POST /api/resumes/optimize`)**
   - Stateful `LangGraph` workflow (`Job Agent → Matching Agent → Optimizer Agent`) with conditional routing and execution trace.
   - Generates grounded before-and-after bullet improvements (no fabrication), whole-resume tips, and a tailored cover letter with **Human-in-the-Loop** Accept/Reject controls.
4. **AI Mock Interviewer (`POST /api/interviews/start`, `/answer`)**
   - Role-specific Technical & HR interviews with structured rubric grading (`score/10`, strengths, improvements, ideal summary) and session average tracking.
5. **Personalized Learning Roadmap (`POST /api/roadmap`)**
   - Converts missing skills into a day-by-day hands-on study plan with progress checkboxes.
6. **Kanban Application Tracker & Auth (`/api/auth/*`, `/api/user/*`)**
   - `bcrypt` password hashing + JWT authentication with SQLAlchemy persistence (SQLite locally, PostgreSQL on Neon/Supabase in production).

---

## Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend:** FastAPI, Python 3.11, Pydantic, SQLAlchemy
- **AI & Orchestration:** Google Gemini (`gemini-2.5-flash`, `gemini-embedding-001`), LangGraph, LangChain Core
- **Database:** PostgreSQL (Neon / Supabase) with local SQLite fallback

---

## Local Setup

### 1. Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
copy .env.example .env   # Add your GEMINI_API_KEY (and optional Neon DATABASE_URL)
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Free Cloud Deployment

- **Database:** Create a free PostgreSQL project on **Neon** (`neon.tech`) and set `DATABASE_URL` in your backend environment.
- **Backend:** Deploy `backend/` as a Web Service on **Render** (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
- **Frontend:** Deploy `frontend/` on **Vercel** with `NEXT_PUBLIC_API_URL` pointing to your Render URL.
