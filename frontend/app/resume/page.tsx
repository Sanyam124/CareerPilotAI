"use client";

import { useState } from "react";
import { ResumeProfile, useCareer } from "@/context/CareerContext";

export default function ResumeAnalyzerPage() {
  const { resume, setResume } = useCareer();
  const [file, setFile] = useState<File | null>(null);
  const [newSkill, setNewSkill] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const res = await fetch(`${apiUrl}/api/resumes/analyze`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || `Request failed (${res.status})`);
      }
      setResume(data as ResumeProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resume || !newSkill.trim()) return;
    if (!resume.skills.includes(newSkill.trim())) {
      setResume({ ...resume, skills: [...resume.skills, newSkill.trim()] });
    }
    setNewSkill("");
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    if (!resume) return;
    setResume({
      ...resume,
      skills: resume.skills.filter((s) => s !== skillToRemove),
    });
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 sm:py-10 break-words">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            AI Resume Analyzer
          </h1>
          <p className="mt-1 text-stone-600">
            Upload your PDF once—we extract your profile and let you edit skills inline.
          </p>
        </div>
        {resume && (
          <button
            type="button"
            onClick={() => setResume(null)}
            className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Delete Saved Resume
          </button>
        )}
      </div>

      <form
        onSubmit={handleAnalyze}
        className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-stone-600 file:mr-4 file:rounded-xl file:border-0 file:bg-blue-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
          />
          <button
            type="submit"
            disabled={!file || loading}
            className="shrink-0 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Analyzing PDF..." : resume ? "Re-Analyze PDF" : "Analyze Resume"}
          </button>
        </div>
        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </form>

      {resume && (
        <div className="mt-8 space-y-6">
          {/* Candidate Card */}
          <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-stone-900">
              {resume.candidate.name}
            </h2>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
              {resume.candidate.degree && <span>{resume.candidate.degree}</span>}
              {resume.candidate.university && (
                <span>· {resume.candidate.university}</span>
              )}
              {resume.candidate.email && <span>· {resume.candidate.email}</span>}
            </div>
            {resume.summary && (
              <p className="mt-3 text-sm text-stone-700 leading-relaxed">
                {resume.summary}
              </p>
            )}
          </section>

          {/* Editable Skills */}
          <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500">
                Extracted Skills ({resume.skills.length})
              </h3>
              <form onSubmit={handleAddSkill} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Add missing skill..."
                  className="flex-1 min-w-[140px] rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  + Add
                </button>
              </form>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {resume.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-200"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="text-blue-400 hover:text-blue-700 font-bold"
                    title="Remove skill"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </section>

          {/* Experience */}
          {resume.experience.length > 0 && (
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500">
                Experience ({resume.experience.length})
              </h3>
              <div className="mt-4 space-y-4">
                {resume.experience.map((exp, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-stone-200 bg-stone-50/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-bold text-stone-900">
                        {exp.role} · <span className="text-blue-600">{exp.company}</span>
                      </h4>
                      {exp.duration && (
                        <span className="text-xs font-medium text-stone-500">
                          {exp.duration}
                        </span>
                      )}
                    </div>
                    {exp.highlights.length > 0 && (
                      <ul className="mt-2 list-disc pl-5 space-y-1 text-xs text-stone-700">
                        {exp.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Projects */}
          {resume.projects.length > 0 && (
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500">
                Projects ({resume.projects.length})
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {resume.projects.map((proj) => (
                  <div
                    key={proj.name}
                    className="rounded-xl border border-stone-200 bg-stone-50/60 p-4"
                  >
                    <h4 className="font-bold text-stone-900">{proj.name}</h4>
                    <p className="mt-1 text-xs text-stone-600">
                      {proj.description}
                    </p>
                    {proj.highlights && proj.highlights.length > 0 && (
                      <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-stone-700">
                        {proj.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {proj.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-700 border border-orange-200"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
