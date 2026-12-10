"use client";

import Link from "next/link";
import { useState } from "react";
import { ResumeProfile, useCareer } from "@/context/CareerContext";

type BulletSuggestion = {
  original: string;
  suggested: string;
  reason: string;
  requires_user_approval: boolean;
};

type OptimizeResponse = {
  match_report: {
    role: string;
    match_score: number;
  };
  optimization: {
    tailored_summary: string;
    cover_letter: string;
    general_tips: string[];
    suggestions: BulletSuggestion[];
  };
  workflow_trace: string[];
};

function formatFullResume(r: ResumeProfile): string {
  const parts: string[] = [];
  parts.push(`Candidate: ${r.candidate.name}`);
  if (r.candidate.degree) parts.push(`Degree: ${r.candidate.degree}`);
  if (r.summary) parts.push(`Summary: ${r.summary}`);
  if (r.skills.length) parts.push(`Skills: ${r.skills.join(", ")}`);
  if (r.experience.length) {
    parts.push("Experience:");
    r.experience.forEach((e) => {
      parts.push(`- ${e.role} at ${e.company} (${e.duration || "N/A"})`);
      e.highlights.forEach((h) => parts.push(`  * ${h}`));
    });
  }
  if (r.projects.length) {
    parts.push("Projects:");
    r.projects.forEach((p) => {
      parts.push(`- ${p.name} [${p.technologies.join(", ")}]: ${p.description}`);
      p.highlights?.forEach((h) => parts.push(`  * ${h}`));
    });
  }
  if (r.certifications.length) {
    parts.push(`Certifications: ${r.certifications.join(", ")}`);
  }
  return parts.join("\n");
}

export default function OptimizerPage() {
  const { resume, jobDescription, setJobDescription } = useCareer();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OptimizeResponse | null>(null);
  const [decisions, setDecisions] = useState<
    Record<number, "accepted" | "rejected">
  >({});
  const [copied, setCopied] = useState(false);
  const [copiedLetter, setCopiedLetter] = useState(false);

  const sampleJd = `Full-Stack Software Engineer Intern\nRequired Skills: React, Next.js, TypeScript, Python, FastAPI, PostgreSQL\nPreferred Skills: Docker, LangChain, REST APIs\nResponsibilities:\n- Build responsive UI components with React and Next.js.\n- Design and maintain FastAPI REST endpoints.\n- Integrate AI workflows and optimize database queries.`;

  const handleOptimize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resume || !jobDescription.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setDecisions({});
    setCopied(false);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const res = await fetch(`${apiUrl}/api/resumes/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_skills: resume.skills,
          resume_context: formatFullResume(resume),
          job_description: jobDescription,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `Request failed (${res.status})`);
      setResult(data as OptimizeResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAccepted = async () => {
    if (!result) return;
    const bullets = result.optimization.suggestions.map((s, idx) =>
      decisions[idx] === "rejected" ? `- ${s.original}` : `- ${s.suggested}`
    );
    const text = [
      `TARGET ROLE: ${result.match_report.role}`,
      `\nPROFESSIONAL SUMMARY:\n${result.optimization.tailored_summary}`,
      `\nOPTIMIZED BULLETS:\n${bullets.join("\n")}`,
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 sm:py-10 break-words">
      <h1 className="text-3xl font-extrabold tracking-tight">
        AI Resume Optimizer
      </h1>
      <p className="mt-1 text-stone-600">
        {resume
          ? `Analyzing ${resume.candidate.name}'s full resume (${resume.experience.length} experience, ${resume.projects.length} projects, ${resume.skills.length} skills).`
          : "Upload your resume once so we can analyze your entire profile."}
      </p>

      {!resume && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>No resume loaded yet. Upload once and we’ll remember it everywhere.</span>
          <Link
            href="/resume"
            className="shrink-0 self-start sm:self-auto rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Upload Resume →
          </Link>
        </div>
      )}

      <form
        onSubmit={handleOptimize}
        className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div>
          <div className="flex items-center justify-between">
            <label className="block text-sm font-semibold text-stone-700">
              Target Job Description
            </label>
            <button
              type="button"
              onClick={() => setJobDescription(sampleJd)}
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
            placeholder="Paste the target job description here..."
          />
        </div>

        <button
          type="submit"
          disabled={!resume || !jobDescription.trim() || loading}
          className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Analyzing Whole Resume..." : "Optimize Full Resume"}
        </button>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </form>

      {result && (
        <div className="mt-8 space-y-6">
          {/* Header with Match Score & Export */}
          <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                LangGraph Optimization Report
              </span>
              <h2 className="text-xl font-bold text-stone-900">
                {result.match_report.role} ·{" "}
                <span className="text-blue-600">
                  {result.match_report.match_score}% Match
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={handleCopyAccepted}
              className="shrink-0 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              {copied ? "✓ Copied to Clipboard" : "Copy Accepted Changes"}
            </button>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              LangGraph Agent Execution Trace
            </h3>
            <ol className="mt-3 space-y-2">
              {result.workflow_trace.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2.5 text-sm text-stone-700"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                    {idx + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Suggested Professional Summary
            </h3>
            <p className="mt-2 text-sm text-stone-800 leading-relaxed">
              {result.optimization.tailored_summary}
            </p>
          </section>

          {result.optimization.cover_letter && (
            <section className="rounded-2xl border border-blue-200 bg-blue-50/40 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  AI-Tailored Cover Letter
                </h3>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(
                      result.optimization.cover_letter
                    );
                    setCopiedLetter(true);
                    setTimeout(() => setCopiedLetter(false), 2500);
                  }}
                  className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  {copiedLetter ? "✓ Copied" : "Copy Cover Letter"}
                </button>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-stone-800 leading-relaxed">
                {result.optimization.cover_letter}
              </p>
            </section>
          )}

          {result.optimization.general_tips?.length > 0 && (
            <section className="rounded-2xl border border-orange-200 bg-orange-50/50 p-6 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-orange-700">
                Whole-Resume Improvement Tips
              </h3>
              <ul className="mt-3 list-disc pl-5 space-y-1.5 text-sm text-stone-800">
                {result.optimization.general_tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500">
              Before &amp; After Bullet Improvements (Human-in-the-Loop)
            </h3>
            {result.optimization.suggestions.map((item, idx) => {
              const decision = decisions[idx];
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0 rounded-xl bg-stone-50 p-4 border border-stone-200">
                      <div className="text-xs font-bold text-stone-500">
                        ORIGINAL
                      </div>
                      <p className="mt-1 text-sm text-stone-700 break-words">
                        {item.original}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-emerald-50/70 p-4 border border-emerald-200">
                      <div className="text-xs font-bold text-emerald-700">
                        SUGGESTED
                      </div>
                      <p className="mt-1 text-sm text-stone-900 font-medium break-words">
                        {item.suggested}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-stone-600">
                    <strong>Why:</strong> {item.reason}
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDecisions((d) => ({ ...d, [idx]: "accepted" }))
                      }
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                        decision === "accepted"
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {decision === "accepted" ? "✓ Accepted" : "Accept"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDecisions((d) => ({ ...d, [idx]: "rejected" }))
                      }
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                        decision === "rejected"
                          ? "bg-stone-700 text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      {decision === "rejected" ? "✕ Rejected" : "Reject"}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}
    </main>
  );
}
