"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCareer } from "@/context/CareerContext";

type SkillMatchDetail = {
  skill: string;
  importance: "required" | "preferred";
  status: "exact_match" | "semantic_match" | "missing";
  matched_with?: string | null;
  similarity: number;
};

type MatchReport = {
  role: string;
  match_score: number;
  matched_skills: SkillMatchDetail[];
  missing_skills: SkillMatchDetail[];
  recommendation: string;
};

function ScoreGauge({ score }: { score: number }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score >= 75 ? "#10b981" : score >= 50 ? "#f97316" : "#ef4444";

  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="#e7e5e4"
          strokeWidth="8"
        />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-xl font-extrabold text-stone-900">{score}%</div>
        <div className="text-[10px] font-semibold text-stone-500">MATCH</div>
      </div>
    </div>
  );
}

export default function MatchingPage() {
  const {
    resume,
    jobDescription,
    setJobDescription,
    setMissingSkills,
    setLatestMatch,
    addApplication,
  } = useCareer();
  const [skillsInput, setSkillsInput] = useState("");
  const [companyInput, setCompanyInput] = useState("");
  const [savedToTracker, setSavedToTracker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<MatchReport | null>(null);

  useEffect(() => {
    if (resume?.skills?.length) {
      setSkillsInput(resume.skills.join(", "));
    }
  }, [resume]);

  const handleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobDescription.trim()) return;

    setLoading(true);
    setError(null);
    setReport(null);
    setSavedToTracker(false);

    try {
      const candidateSkills = skillsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const res = await fetch(`${apiUrl}/api/matching/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_skills: candidateSkills,
          job_description: jobDescription,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || `Request failed (${res.status})`);
      }
      const matchData = data as MatchReport;
      setReport(matchData);
      setMissingSkills(matchData.missing_skills.map((m) => m.skill));
      setLatestMatch({
        role: matchData.role,
        score: matchData.match_score,
        matchedCount: matchData.matched_skills.length,
        missingCount: matchData.missing_skills.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToTracker = () => {
    if (!report) return;
    addApplication({
      company: companyInput.trim() || "Target Company",
      role: report.role,
      status: "Interested",
      matchScore: report.match_score,
    });
    setSavedToTracker(true);
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 sm:py-10 break-words">
      <h1 className="text-3xl font-extrabold tracking-tight">
        Intelligent Job Matching Engine
      </h1>
      <p className="mt-1 text-stone-600">
        {resume
          ? `Auto-loaded ${resume.skills.length} skills from ${resume.candidate.name}'s resume.`
          : "Combines exact matching, Gemini semantic embeddings, and weighted scoring."}
      </p>

      <form
        onSubmit={handleMatch}
        className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Your Skills
            </label>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
              placeholder="Upload resume or enter comma-separated skills..."
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Company Name (optional, for Tracker)
            </label>
            <input
              type="text"
              value={companyInput}
              onChange={(e) => setCompanyInput(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
              placeholder="e.g. Google, Stripe, Razorpay..."
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-sm font-semibold text-stone-700">
              Target Job Description
            </label>
            <button
              type="button"
              onClick={() =>
                setJobDescription(
                  "Frontend Developer Intern\nRequired Skills: React, JavaScript, TypeScript, Next.js, HTML, CSS\nPreferred Skills: REST APIs, Tailwind CSS, Git\nResponsibilities:\n- Develop reusable UI components.\n- Integrate REST APIs and optimize performance."
                )
              }
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Load Sample JD
            </button>
          </div>
          <textarea
            rows={5}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            placeholder="Paste the job requirements and responsibilities here..."
          />
        </div>

        <button
          type="submit"
          disabled={!jobDescription.trim() || loading}
          className="rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Running Hybrid Match..." : "Calculate Match Score"}
        </button>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </form>

      {report && (
        <div className="mt-8 space-y-6">
          <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 min-w-0">
              <ScoreGauge score={report.match_score} />
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Target Role
                </span>
                <h2 className="text-2xl font-bold text-stone-900">
                  {report.role}
                </h2>
                <p className="mt-1.5 text-sm text-stone-600">
                  {report.recommendation}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSaveToTracker}
                disabled={savedToTracker}
                className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:bg-emerald-600"
              >
                {savedToTracker ? "✓ Saved to Tracker" : "+ Save to Tracker"}
              </button>
              {report.missing_skills.length > 0 && (
                <Link
                  href="/roadmap"
                  className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-center text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Build Study Roadmap →
                </Link>
              )}
            </div>
          </section>

          <div className="grid gap-6 sm:grid-cols-2">
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-700">
                Matched Skills ({report.matched_skills.length})
              </h3>
              <ul className="mt-3 space-y-2">
                {report.matched_skills.map((item) => (
                  <li
                    key={item.skill}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 border border-emerald-200"
                  >
                    <span>
                      {item.skill}{" "}
                      <span className="opacity-70">({item.importance})</span>
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold">
                      {item.status === "exact_match"
                        ? "Exact"
                        : `Semantic (${Math.round(item.similarity * 100)}%)`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-orange-700">
                Missing Skills ({report.missing_skills.length})
              </h3>
              <ul className="mt-3 space-y-2">
                {report.missing_skills.map((item) => (
                  <li
                    key={item.skill}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-orange-50 px-3 py-2 text-xs font-medium text-orange-800 border border-orange-200"
                  >
                    <span>{item.skill}</span>
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold uppercase">
                      {item.importance}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
