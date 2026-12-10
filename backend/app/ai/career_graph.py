import os
from typing import Any, Dict, List, Optional, TypedDict
from google import genai
from google.genai import types
from langgraph.graph import END, StateGraph

from app.schemas.job import JobProfile, MatchReport
from app.schemas.optimizer import ResumeOptimizationReport
from app.services.job_matcher import analyze_job_description, compute_hybrid_match


class CareerGraphState(TypedDict):
    """Shared state passed between LangGraph agent nodes."""

    candidate_skills: List[str]
    resume_context: str
    job_description: str
    job_profile: Optional[JobProfile]
    match_report: Optional[MatchReport]
    optimization: Optional[ResumeOptimizationReport]
    workflow_trace: List[str]


def job_agent_node(state: CareerGraphState) -> Dict[str, Any]:
    """Node 1: Job Description Intelligence Agent."""
    job_profile = analyze_job_description(state["job_description"])
    trace = list(state.get("workflow_trace", []))
    trace.append(f"Job Agent: Extracted {len(job_profile.required_skills)} required skills for {job_profile.role}")
    return {"job_profile": job_profile, "workflow_trace": trace}


def matching_agent_node(state: CareerGraphState) -> Dict[str, Any]:
    """Node 2: Hybrid Matching Agent."""
    job_profile = state["job_profile"]
    assert job_profile is not None
    match_report = compute_hybrid_match(state["candidate_skills"], job_profile)
    trace = list(state.get("workflow_trace", []))
    trace.append(f"Matching Agent: Computed {match_report.match_score}% hybrid match score")
    return {"match_report": match_report, "workflow_trace": trace}


def optimizer_agent_node(state: CareerGraphState) -> Dict[str, Any]:
    """Node 3: AI Resume Optimizer Agent (analyzes whole resume, no fabrication)."""
    api_key = os.getenv("GEMINI_API_KEY")
    client = genai.Client(api_key=api_key)

    job_profile = state["job_profile"]
    match_report = state["match_report"]
    resume_context = state["resume_context"]

    prompt = (
        f"Target Role: {job_profile.role if job_profile else 'Software Role'}\n"
        f"Required Skills: {', '.join(job_profile.required_skills) if job_profile else ''}\n"
        f"Missing Skills: {', '.join(m.skill for m in match_report.missing_skills) if match_report else ''}\n"
        f"Candidate Skills: {', '.join(state['candidate_skills'])}\n\n"
        f"Full Candidate Resume Context:\n{resume_context}"
    )

    system_instruction = (
        "You are an expert technical resume coach. Improve the candidate's existing "
        "resume bullet points to better highlight impact and alignment with the target role, "
        "and write a concise, tailored cover letter grounded in their real projects and skills. "
        "CRITICAL RULE: Never fabricate experience, tools, or metrics the candidate does not have. "
        "Every suggestion must set requires_user_approval=True."
    )

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            response_mime_type="application/json",
            response_schema=ResumeOptimizationReport,
            temperature=0.2,
        ),
    )
    optimization = ResumeOptimizationReport.model_validate_json(response.text)
    trace = list(state.get("workflow_trace", []))
    trace.append(f"Optimizer Agent: Generated {len(optimization.suggestions)} grounded suggestions")
    return {"optimization": optimization, "workflow_trace": trace}


def _route_after_match(state: CareerGraphState) -> str:
    """Conditional edge: run optimizer if resume context is provided."""
    if state.get("resume_context"):
        return "optimizer_agent"
    return END


def build_career_graph():
    """Compile the LangGraph workflow."""
    graph = StateGraph(CareerGraphState)
    graph.add_node("job_agent", job_agent_node)
    graph.add_node("matching_agent", matching_agent_node)
    graph.add_node("optimizer_agent", optimizer_agent_node)

    graph.set_entry_point("job_agent")
    graph.add_edge("job_agent", "matching_agent")
    graph.add_conditional_edges("matching_agent", _route_after_match)
    graph.add_edge("optimizer_agent", END)

    return graph.compile()


career_workflow = build_career_graph()
