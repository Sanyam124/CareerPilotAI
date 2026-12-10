"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type CandidateInfo = {
  name: string;
  email?: string | null;
  phone?: string | null;
  degree?: string | null;
  university?: string | null;
};

export type ExperienceItem = {
  role: string;
  company: string;
  duration?: string | null;
  highlights: string[];
};

export type ProjectItem = {
  name: string;
  description: string;
  highlights?: string[];
  technologies: string[];
};

export type ResumeProfile = {
  candidate: CandidateInfo;
  summary?: string | null;
  skills: string[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  certifications: string[];
};

export type LatestMatch = {
  role: string;
  score: number;
  matchedCount: number;
  missingCount: number;
};

export type AppStatus = "Interested" | "Applied" | "Interview" | "Selected";

export type ApplicationItem = {
  id: string;
  company: string;
  role: string;
  status: AppStatus;
  matchScore?: number;
  createdAt: string;
};

export type AuthUser = {
  id: number;
  name: string;
  email: string;
};

type CareerContextType = {
  user: AuthUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  resume: ResumeProfile | null;
  setResume: (r: ResumeProfile | null) => void;
  jobDescription: string;
  setJobDescription: (jd: string) => void;
  missingSkills: string[];
  setMissingSkills: (skills: string[]) => void;
  latestMatch: LatestMatch | null;
  setLatestMatch: (m: LatestMatch | null) => void;
  applications: ApplicationItem[];
  setApplications: (apps: ApplicationItem[]) => void;
  addApplication: (app: Omit<ApplicationItem, "id" | "createdAt">) => void;
  clearAllData: () => void;
};

const CareerContext = createContext<CareerContextType | undefined>(undefined);
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function CareerProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [resume, setResumeState] = useState<ResumeProfile | null>(null);
  const [jobDescription, setJobDescriptionState] = useState("");
  const [missingSkills, setMissingSkillsState] = useState<string[]>([]);
  const [latestMatch, setLatestMatchState] = useState<LatestMatch | null>(null);
  const [applications, setApplicationsState] = useState<ApplicationItem[]>([]);

  const fetchUserData = async (authToken: string) => {
    try {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [meRes, resumeRes, appsRes] = await Promise.all([
        fetch(`${API_URL}/api/auth/me`, { headers }),
        fetch(`${API_URL}/api/user/resume`, { headers }),
        fetch(`${API_URL}/api/user/applications`, { headers }),
      ]);
      if (meRes.ok) {
        setUser(await meRes.json());
      } else {
        localStorage.removeItem("cp_token");
        setToken(null);
        return;
      }
      if (resumeRes.ok) {
        const rData = await resumeRes.json();
        if (rData.resume) setResumeState(rData.resume);
      }
      if (appsRes.ok) {
        setApplicationsState(await appsRes.json());
      }
    } catch {
      // Ignore network errors on startup
    }
  };

  useEffect(() => {
    try {
      const savedToken = localStorage.getItem("cp_token");
      if (savedToken) {
        setToken(savedToken);
        fetchUserData(savedToken);
      } else {
        const r = localStorage.getItem("cp_resume");
        const apps = localStorage.getItem("careerpilot_apps");
        if (r) setResumeState(JSON.parse(r));
        if (apps) setApplicationsState(JSON.parse(apps));
      }
      const jd = localStorage.getItem("cp_jd");
      const ms = localStorage.getItem("cp_missing_skills");
      const lm = localStorage.getItem("cp_latest_match");
      if (jd) setJobDescriptionState(jd);
      if (ms) setMissingSkillsState(JSON.parse(ms));
      if (lm) setLatestMatchState(JSON.parse(lm));
    } catch {
      // Ignore corrupted localStorage
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Login failed");
    localStorage.setItem("cp_token", data.token);
    setToken(data.token);
    setUser(data.user);
    await fetchUserData(data.token);
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Registration failed");
    localStorage.setItem("cp_token", data.token);
    setToken(data.token);
    setUser(data.user);
    await fetchUserData(data.token);
  };

  const logout = () => {
    localStorage.removeItem("cp_token");
    setToken(null);
    setUser(null);
    setResumeState(null);
    setApplicationsState([]);
  };

  const setResume = (r: ResumeProfile | null) => {
    setResumeState(r);
    if (r) localStorage.setItem("cp_resume", JSON.stringify(r));
    else localStorage.removeItem("cp_resume");

    if (token) {
      fetch(`${API_URL}/api/user/resume`, {
        method: r ? "PUT" : "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: r ? JSON.stringify(r) : undefined,
      }).catch(() => {});
    }
  };

  const setJobDescription = (jd: string) => {
    setJobDescriptionState(jd);
    if (jd) localStorage.setItem("cp_jd", jd);
    else localStorage.removeItem("cp_jd");
  };

  const setMissingSkills = (skills: string[]) => {
    setMissingSkillsState(skills);
    if (skills.length > 0)
      localStorage.setItem("cp_missing_skills", JSON.stringify(skills));
    else localStorage.removeItem("cp_missing_skills");
  };

  const setLatestMatch = (m: LatestMatch | null) => {
    setLatestMatchState(m);
    if (m) localStorage.setItem("cp_latest_match", JSON.stringify(m));
    else localStorage.removeItem("cp_latest_match");
  };

  const setApplications = (apps: ApplicationItem[]) => {
    // Detect deleted or status-updated items when logged in
    if (token) {
      const prevIds = new Set(apps.map((a) => a.id));
      applications.forEach((oldApp) => {
        if (!prevIds.has(oldApp.id)) {
          fetch(`${API_URL}/api/user/applications/${oldApp.id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        }
      });
      apps.forEach((newApp) => {
        const old = applications.find((a) => a.id === newApp.id);
        if (old && old.status !== newApp.status) {
          fetch(`${API_URL}/api/user/applications/${newApp.id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ status: newApp.status }),
          }).catch(() => {});
        }
      });
    }
    setApplicationsState(apps);
    localStorage.setItem("careerpilot_apps", JSON.stringify(apps));
  };

  const addApplication = (app: Omit<ApplicationItem, "id" | "createdAt">) => {
    if (token) {
      fetch(`${API_URL}/api/user/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          company: app.company,
          role: app.role,
          status: app.status,
          match_score: app.matchScore ?? null,
        }),
      })
        .then((r) => r.json())
        .then((created) => setApplicationsState((prev) => [created, ...prev]))
        .catch(() => {});
    } else {
      const next: ApplicationItem[] = [
        {
          ...app,
          id: crypto.randomUUID(),
          createdAt: new Date().toLocaleDateString(),
        },
        ...applications,
      ];
      setApplicationsState(next);
      localStorage.setItem("careerpilot_apps", JSON.stringify(next));
    }
  };

  const clearAllData = () => {
    setResume(null);
    setJobDescriptionState("");
    setMissingSkillsState([]);
    setLatestMatchState(null);
    localStorage.removeItem("cp_jd");
    localStorage.removeItem("cp_missing_skills");
    localStorage.removeItem("cp_latest_match");
  };

  return (
    <CareerContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        resume,
        setResume,
        jobDescription,
        setJobDescription,
        missingSkills,
        setMissingSkills,
        latestMatch,
        setLatestMatch,
        applications,
        setApplications,
        addApplication,
        clearAllData,
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}

export function useCareer() {
  const ctx = useContext(CareerContext);
  if (!ctx) throw new Error("useCareer must be used inside CareerProvider");
  return ctx;
}
