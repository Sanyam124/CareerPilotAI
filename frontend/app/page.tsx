"use client";

import Link from "next/link";
import { useCareer } from "@/context/CareerContext";

export default function Home() {
  const { resume, latestMatch, missingSkills, applications } = useCareer();

  const steps = [
    { label: "Upload & Parse Resume", done: !!resume, href: "/resume" },
    { label: "Run Hybrid Job Match", done: !!latestMatch, href: "/matching" },
    { label: "Generate Study Roadmap", done: missingSkills.length > 0, href: "/roadmap" },
    { label: "Track Applications", done: applications.length > 0, href: "/applications" },
  ];
  const completedSteps = steps.filter((s) => s.done).length;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
      {/* Eye-Catching Gradient Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-orange-500 p-6 sm:p-8 text-white shadow-md">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              Command Center · Autonomous Career Intelligence
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {resume
                ? `Welcome back, ${resume.candidate.name.split(" ")[0]}!`
                : "Land your next role faster with AI."}
            </h1>
            <p className="mt-2 text-sm text-blue-50/90 leading-relaxed">
              Parse your resume once, calculate hybrid skill-match scores, generate tailored bullets &amp; cover letters with LangGraph, and practice mock interviews.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={resume ? "/matching" : "/resume"}
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 shadow-sm transition hover:bg-blue-50"
            >
              {resume ? "Match a New Job →" : "Upload Resume →"}
            </Link>
            <Link
              href="/interview"
              className="rounded-xl bg-white/15 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
            >
              Mock Interview
            </Link>
          </div>
        </div>
      </section>

      {/* Live KPI Cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Resume Profile
          </div>
          <div className="mt-2 text-2xl font-extrabold text-stone-900">
            {resume ? `${resume.skills.length} Skills` : "Not Loaded"}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            {resume
              ? `${resume.projects.length} projects · ${resume.experience.length} experience`
              : "Upload PDF to extract profile"}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Latest Match Score
          </div>
          <div className="mt-2 text-2xl font-extrabold text-blue-600">
            {latestMatch ? `${latestMatch.score}%` : "—"}
          </div>
          <div className="mt-1 truncate text-xs text-stone-500">
            {latestMatch ? latestMatch.role : "Run Job Matcher to score fit"}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Skill Gaps Identified
          </div>
          <div className="mt-2 text-2xl font-extrabold text-orange-500">
            {missingSkills.length}
          </div>
          <div className="mt-1 truncate text-xs text-stone-500">
            {missingSkills.length > 0
              ? missingSkills.slice(0, 3).join(", ")
              : "No gaps analyzed yet"}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Active Applications
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-600">
            {applications.length}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            {applications.filter((a) => a.status === "Interview").length} in interview stage
          </div>
        </div>
      </div>

      {/* Career Readiness Checklist */}
      <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Career Readiness Workflow
            </h2>
            <p className="text-xs text-stone-500">
              {completedSteps} of {steps.length} workflow stages active
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            {Math.round((completedSteps / steps.length) * 100)}% Ready
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <Link
              key={step.label}
              href={step.href}
              className={`rounded-xl border p-3.5 transition ${
                step.done
                  ? "border-emerald-200 bg-emerald-50/60"
                  : "border-stone-200 bg-stone-50/70 hover:border-blue-300"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className={step.done ? "text-emerald-700" : "text-stone-400"}>
                  STEP 0{i + 1}
                </span>
                <span>{step.done ? "✓" : "→"}</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-stone-900">
                {step.label}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Core Modules Grid */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            tag: "01 · Extraction",
            title: "AI Resume Analyzer",
            desc: "Extract skills, projects, experience & edit them inline.",
            href: "/resume",
            accent: "border-t-blue-600",
            pill: "bg-blue-50 text-blue-700",
          },
          {
            tag: "02 · Hybrid AI",
            title: "Hybrid Job Matcher",
            desc: "Exact + Gemini semantic embeddings with 1-click Save to Tracker.",
            href: "/matching",
            accent: "border-t-orange-500",
            pill: "bg-orange-50 text-orange-700",
          },
          {
            tag: "03 · LangGraph",
            title: "Resume Optimizer & Cover Letter",
            desc: "Multi-agent workflow with human approval, cover letter & export.",
            href: "/optimizer",
            accent: "border-t-emerald-500",
            pill: "bg-emerald-50 text-emerald-700",
          },
          {
            tag: "04 · Practice",
            title: "AI Mock Interviewer",
            desc: "Technical & HR interviews with rubric scoring & session average.",
            href: "/interview",
            accent: "border-t-blue-600",
            pill: "bg-blue-50 text-blue-700",
          },
          {
            tag: "05 · Upskill",
            title: "Learning Roadmap",
            desc: "Day-by-day study plan auto-built from your missing skills.",
            href: "/roadmap",
            accent: "border-t-orange-500",
            pill: "bg-orange-50 text-orange-700",
          },
          {
            tag: "06 · Pipeline",
            title: "Application Tracker",
            desc: "Kanban pipeline with match score badges & analytics.",
            href: "/applications",
            accent: "border-t-emerald-500",
            pill: "bg-emerald-50 text-emerald-700",
          },
        ].map((mod) => (
          <Link
            key={mod.title}
            href={mod.href}
            className={`group rounded-2xl border border-stone-200 border-t-4 ${mod.accent} bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between`}
          >
            <div>
              <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${mod.pill}`}>
                {mod.tag}
              </span>
              <h3 className="mt-3 text-base font-bold text-stone-900 group-hover:text-blue-600 transition">
                {mod.title}
              </h3>
              <p className="mt-1.5 text-sm text-stone-600">{mod.desc}</p>
            </div>
            <span className="mt-4 inline-block text-xs font-semibold text-blue-600">
              Open Module →
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
