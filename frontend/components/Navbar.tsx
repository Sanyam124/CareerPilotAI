"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useCareer } from "@/context/CareerContext";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { href: "/", label: "Command Center", icon: "grid" },
      { href: "/resume", label: "Resume Analyzer", icon: "file" },
      { href: "/matching", label: "Job Matcher", icon: "target" },
      { href: "/optimizer", label: "Resume Optimizer", icon: "sparkles" },
    ],
  },
  {
    label: "Preparation & Pipeline",
    items: [
      { href: "/interview", label: "Mock Interviewer", icon: "mic" },
      { href: "/roadmap", label: "Learning Roadmap", icon: "map" },
      { href: "/applications", label: "App Tracker", icon: "kanban" },
    ],
  },
];

function NavIcon({ name, active }: { name: string; active: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? "text-blue-600" : "text-stone-400"}`;
  switch (name) {
    case "grid":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "file":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      );
    case "target":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4" />
        </svg>
      );
    case "sparkles":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
        </svg>
      );
    case "mic":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="9" y="2" width="6" height="11" rx="3" />
          <path d="M5 10a7 7 0 0 0 14 0" />
          <line x1="12" y1="17" x2="12" y2="22" />
        </svg>
      );
    case "map":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="5" height="16" rx="1" />
          <rect x="10" y="4" width="5" height="11" rx="1" />
          <rect x="17" y="4" width="4" height="14" rx="1" />
        </svg>
      );
  }
}

export default function Navbar() {
  const pathname = usePathname();
  const { user, logout, resume, latestMatch, clearAllData } = useCareer();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-orange-500 text-xs font-bold text-white">
            CP
          </div>
          <span className="font-bold text-stone-900">
            CareerPilot <span className="text-blue-600">AI</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700"
        >
          {mobileOpen ? "Close" : "Menu"}
        </button>
      </div>

      {/* Desktop Fixed Sidebar + Mobile Drawer */}
      <aside
        className={`${
          mobileOpen ? "fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-white pt-16" : "hidden"
        } lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-stone-200 bg-white px-4 py-6`}
      >
        <div>
          <Link href="/" className="hidden lg:flex items-center gap-2.5 px-2 mb-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-orange-500 text-white font-bold shadow-sm">
              CP
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-stone-900 leading-none">
                CareerPilot <span className="text-blue-600">AI</span>
              </div>
              <div className="text-[11px] font-medium text-stone-400 mt-0.5">
                Career Intelligence
              </div>
            </div>
          </Link>

          <div className="space-y-6">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <div className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  {group.label}
                </div>
                <nav className="mt-2 space-y-1">
                  {group.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                          active
                            ? "bg-blue-50 text-blue-700 font-semibold shadow-xs"
                            : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                        }`}
                      >
                        <NavIcon name={item.icon} active={active} />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Account & Profile Card */}
        <div className="mt-6 space-y-2.5">
          {user ? (
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs">
              <div className="truncate font-semibold text-stone-800">
                {user.name}
              </div>
              <button
                type="button"
                onClick={logout}
                className="text-stone-400 hover:text-red-600 font-semibold"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="block w-full rounded-xl border border-stone-300 bg-white py-2 text-center text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              Sign In / Save to DB
            </Link>
          )}

          <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-3.5">
          {resume ? (
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Profile Active
                </span>
                <button
                  type="button"
                  onClick={clearAllData}
                  title="Delete saved profile & data"
                  className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-stone-500 hover:bg-red-50 hover:text-red-600"
                >
                  Clear
                </button>
              </div>
              <div className="mt-1.5 truncate text-sm font-bold text-stone-900">
                {resume.candidate.name}
              </div>
              <div className="text-xs text-stone-500">
                {resume.skills.length} skills · {resume.projects.length} projects
              </div>
              {latestMatch && (
                <div className="mt-2 rounded-lg bg-white px-2.5 py-1.5 border border-stone-200 text-xs flex items-center justify-between">
                  <span className="truncate text-stone-600">{latestMatch.role}</span>
                  <span className="font-bold text-blue-600">{latestMatch.score}%</span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center">
              <p className="text-xs text-stone-500">No resume uploaded yet</p>
              <Link
                href="/resume"
                onClick={() => setMobileOpen(false)}
                className="mt-2 block w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                + Upload Resume
              </Link>
            </div>
          )}
        </div>
        </div>
      </aside>
    </>
  );
}
