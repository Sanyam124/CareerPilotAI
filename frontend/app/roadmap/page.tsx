"use client";

import { useEffect, useState } from "react";
import { useCareer } from "@/context/CareerContext";

type LearningDayTask = {
  day: number;
  topic: string;
  task: string;
};

type LearningRoadmap = {
  target_role: string;
  plan: LearningDayTask[];
};

export default function RoadmapPage() {
  const { missingSkills: savedMissing } = useCareer();
  const [role, setRole] = useState("");
  const [missingSkills, setMissingSkills] = useState("");

  useEffect(() => {
    if (savedMissing.length > 0) {
      setMissingSkills(savedMissing.join(", "));
    }
  }, [savedMissing]);
  const [days, setDays] = useState(5);
  const [roadmap, setRoadmap] = useState<LearningRoadmap | null>(null);
  const [completed, setCompleted] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRoadmap(null);
    setCompleted({});

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const res = await fetch(`${apiUrl}/api/roadmap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          missing_skills: missingSkills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          days,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to generate roadmap");
      setRoadmap(data as LearningRoadmap);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error generating roadmap");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 sm:py-10 break-words">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Personalized Learning Roadmap
        </h1>
        <p className="mt-2 text-stone-600">
          Turn your skill gaps into a structured, day-by-day study plan.
        </p>

        <form
          onSubmit={handleGenerate}
          className="mt-6 grid gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:grid-cols-3"
        >
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Target Role
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Missing Skills
            </label>
            <input
              type="text"
              value={missingSkills}
              onChange={(e) => setMissingSkills(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Days
            </label>
            <input
              type="number"
              min={3}
              max={14}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
            >
              {loading ? "Generating Plan..." : "Generate Roadmap"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {roadmap && (
          <div className="mt-8 space-y-3">
            {roadmap.plan.map((item) => (
              <label
                key={item.day}
                className={`flex cursor-pointer items-start gap-4 rounded-2xl border p-5 shadow-sm transition ${
                  completed[item.day]
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-stone-200 bg-white"
                }`}
              >
                <input
                  type="checkbox"
                  checked={!!completed[item.day]}
                  onChange={() =>
                    setCompleted((c) => ({ ...c, [item.day]: !c[item.day] }))
                  }
                  className="mt-1 h-4 w-4 rounded border-stone-300 text-emerald-600"
                />
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Day {item.day} · {item.topic}
                  </span>
                  <p
                    className={`mt-1 text-sm ${
                      completed[item.day]
                        ? "line-through text-stone-500"
                        : "text-stone-800"
                    }`}
                  >
                    {item.task}
                  </p>
                </div>
              </label>
            ))}
          </div>
        )}
    </main>
  );
}
