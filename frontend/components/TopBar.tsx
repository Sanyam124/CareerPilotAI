"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function TopBar() {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    fetch(`${apiUrl}/health`)
      .then((res) => setOnline(res.ok))
      .catch(() => setOnline(false));
  }, []);

  return (
    <div className="hidden lg:flex items-center justify-between border-b border-stone-200 bg-white/80 px-8 py-3 backdrop-blur-md sticky top-0 z-10">
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold text-stone-400 mr-1">Quick Jump:</span>
        {[
          { href: "/resume", label: "Upload PDF" },
          { href: "/matching", label: "Match Job" },
          { href: "/optimizer", label: "Optimize & Cover Letter" },
          { href: "/interview", label: "Mock Interview" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 font-medium text-stone-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium">
        {online === true ? (
          <>
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-emerald-700">AI Backend Online</span>
          </>
        ) : online === false ? (
          <>
            <span className="h-2 w-2 rounded-full bg-orange-500" />
            <span className="text-orange-700">Backend Offline</span>
          </>
        ) : (
          <span className="text-stone-400">Checking API...</span>
        )}
      </div>
    </div>
  );
}
