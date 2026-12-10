"use client";

import { useState } from "react";
import { AppStatus, useCareer } from "@/context/CareerContext";

const COLUMNS: AppStatus[] = ["Interested", "Applied", "Interview", "Selected"];

export default function ApplicationsPage() {
  const { applications, addApplication, setApplications } = useCareer();
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    addApplication({
      company: company.trim(),
      role: role.trim(),
      status: "Interested",
    });
    setCompany("");
    setRole("");
  };

  const moveStatus = (id: string, status: AppStatus) => {
    setApplications(
      applications.map((a) => (a.id === id ? { ...a, status } : a))
    );
  };

  const deleteApp = (id: string) => {
    setApplications(applications.filter((a) => a.id !== id));
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-10 break-words">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Job Application Tracker
          </h1>
          <p className="mt-1 text-stone-600">
            Track companies, match scores, and interview stages in one Kanban pipeline.
          </p>
        </div>
        <div className="flex gap-3 text-xs font-semibold">
          <span className="rounded-xl border border-stone-200 bg-white px-3.5 py-2">
            Total: {applications.length}
          </span>
          <span className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-blue-700">
            Interviews: {applications.filter((a) => a.status === "Interview").length}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="mt-6 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:flex-row"
      >
        <input
          type="text"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Company (e.g. Google)"
          className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-4 py-2 text-sm"
        />
        <input
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="Role (e.g. SWE Intern)"
          className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-4 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + Add Application
        </button>
      </form>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {COLUMNS.map((col) => (
          <div
            key={col}
            className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
          >
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              {col} ({applications.filter((a) => a.status === col).length})
            </h2>
            <div className="mt-3 space-y-3">
              {applications
                .filter((a) => a.status === col)
                .map((app) => (
                  <div
                    key={app.id}
                    className="rounded-xl border border-stone-200 bg-stone-50 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-sm text-stone-900">
                        {app.company}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteApp(app.id)}
                        className="text-xs text-stone-400 hover:text-red-600"
                        title="Delete application"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      {app.role}
                    </div>
                    {app.matchScore !== undefined && (
                      <span className="mt-2 inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 border border-blue-200">
                        {app.matchScore}% Match
                      </span>
                    )}
                    <select
                      value={app.status}
                      onChange={(e) =>
                        moveStatus(app.id, e.target.value as AppStatus)
                      }
                      className="mt-2.5 w-full rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
                    >
                      {COLUMNS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
