"use client";

import { useEffect, useRef, useState } from "react";
import { useCareer } from "@/context/CareerContext";

type AnswerEvaluation = {
  score: number;
  strengths: string[];
  improvements: string[];
  ideal_answer_summary: string;
};

type SessionRecord = {
  question: string;
  answer: string;
  evaluation: AnswerEvaluation;
};

export default function InterviewPage() {
  const { resume } = useCareer();
  const [role, setRole] = useState("");
  const [interviewType, setInterviewType] = useState("Technical");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [skillsInput, setSkillsInput] = useState("");
  const [questions, setQuestions] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState<AnswerEvaluation | null>(null);
  const [history, setHistory] = useState<SessionRecord[]>([]);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const finalTranscriptRef = useRef<string>("");

  useEffect(() => {
    if (resume?.skills?.length) {
      setSkillsInput(resume.skills.join(", "));
    }
  }, [resume]);

  const speakQuestion = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
      recognitionRef.current = null;
    }
    setListening(false);
  };

  useEffect(() => {
    if (!completed && autoSpeak && questions.length > 0 && questions[currentIdx]) {
      speakQuestion(questions[currentIdx]);
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentIdx, questions, autoSpeak, completed]);

  const toggleListening = () => {
    if (listening) {
      stopListening();
      return;
    }
    const SpeechRec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        "Voice input is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    setError(null);
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    finalTranscriptRef.current = answer ? answer.trimEnd() + " " : "";

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscriptRef.current += transcript + " ";
        } else {
          interim += transcript;
        }
      }
      setAnswer((finalTranscriptRef.current + interim).trimStart());
    };

    recognition.onerror = (e: any) => {
      setListening(false);
      if (e?.error === "not-allowed") {
        setError("Microphone permission denied. Please allow mic access in your browser.");
      }
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role.trim()) return;
    stopListening();
    setLoading(true);
    setError(null);
    setQuestions([]);
    setEvaluation(null);
    setHistory([]);
    setCompleted(false);
    setCurrentIdx(0);
    setAnswer("");

    try {
      const res = await fetch(`${apiUrl}/api/interviews/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          interview_type: interviewType,
          difficulty,
          skills: skillsInput.split(",").map((s) => s.trim()).filter(Boolean),
          num_questions: 5,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to start interview");
      setQuestions(data.questions || []);
      setTimeout(() => textareaRef.current?.focus(), 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error starting interview");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;

    // Always stop recording immediately on submit
    stopListening();
    setLoading(true);
    setError(null);

    try {
      const currentQuestion = questions[currentIdx];
      const submittedAnswer = answer.trim();
      const res = await fetch(`${apiUrl}/api/interviews/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          question: currentQuestion,
          answer: submittedAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to evaluate answer");
      const evalData = data as AnswerEvaluation;

      setEvaluation(evalData);
      setHistory((prev) => [
        ...prev,
        { question: currentQuestion, answer: submittedAnswer, evaluation: evalData },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error evaluating answer");
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    stopListening();
    setAnswer("");
    finalTranscriptRef.current = "";
    setEvaluation(null);
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setTimeout(() => textareaRef.current?.focus(), 80);
    } else {
      setCompleted(true);
    }
  };

  const avgScore =
    history.length > 0
      ? (
          history.reduce((acc, r) => acc + r.evaluation.score, 0) / history.length
        ).toFixed(1)
      : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 sm:py-10 break-words">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            AI Mock Interviewer
          </h1>
          <p className="mt-1 text-stone-600">
            Voice-enabled technical &amp; HR interviews with rubric-based scoring.
          </p>
        </div>
        {avgScore && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
            Session Average: {avgScore} / 10 ({history.length} answered)
          </div>
        )}
      </div>

      {questions.length === 0 ? (
        <form
          onSubmit={handleStart}
          className="mt-6 grid gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:grid-cols-2"
        >
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Target Role
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Frontend Developer, Backend Engineer..."
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Your Skills
            </label>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="e.g. React, Python, FastAPI..."
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Interview Type
            </label>
            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm"
            >
              <option>Technical</option>
              <option>HR / Behavioral</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700">
              Difficulty
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading || !role.trim()}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Generating Questions..." : "Start Mock Interview"}
            </button>
          </div>
        </form>
      ) : completed ? (
        <div className="mt-6 space-y-6">
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-stone-900">
                Interview Complete!
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                {role} · {interviewType} ({difficulty}) — Average Score:{" "}
                <strong className="text-blue-700">{avgScore} / 10</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuestions([]);
                setCompleted(false);
              }}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Start New Interview
            </button>
          </section>

          <div className="space-y-4">
            {history.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-stone-400">
                    Question {idx + 1}
                  </span>
                  <span className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                    {item.evaluation.score}/10
                  </span>
                </div>
                <h3 className="font-bold text-stone-900">{item.question}</h3>
                <p className="text-xs text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200">
                  <strong>Your Answer:</strong> {item.answer}
                </p>
                <p className="text-xs text-stone-700">
                  <strong>Ideal Summary:</strong>{" "}
                  {item.evaluation.ideal_answer_summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Progress Bar */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-600 mb-2">
              <span>
                {role} · {interviewType} ({difficulty})
              </span>
              <span>
                Question {currentIdx + 1} of {questions.length}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{
                  width: `${((currentIdx + 1) / questions.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-stone-900">
                {questions[currentIdx]}
              </h2>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => speakQuestion(questions[currentIdx])}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  🔊 Speak
                </button>
                <label className="flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(e) => setAutoSpeak(e.target.checked)}
                    className="rounded border-stone-300"
                  />
                  Auto-speak
                </label>
              </div>
            </div>

            <form onSubmit={handleSubmitAnswer} className="mt-4 space-y-3">
              <textarea
                ref={textareaRef}
                rows={4}
                value={answer}
                disabled={!!evaluation || loading}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  finalTranscriptRef.current = e.target.value;
                }}
                placeholder="Type or record your spoken answer here..."
                className="w-full rounded-xl border border-stone-300 bg-stone-50 p-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={!!evaluation || loading}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    listening
                      ? "bg-red-600 text-white animate-pulse"
                      : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
                  }`}
                >
                  {listening ? "⏹ Stop Recording" : "🎤 Record Answer"}
                </button>
                <button
                  type="submit"
                  disabled={loading || !answer.trim() || !!evaluation}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? "Evaluating..." : "Submit Answer"}
                </button>
                {evaluation && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    {currentIdx + 1 < questions.length
                      ? "Next Question →"
                      : "Review Scorecard →"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    stopListening();
                    setQuestions([]);
                  }}
                  className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100"
                >
                  End Session
                </button>
              </div>
            </form>
          </div>

          {evaluation && (
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    AI Feedback
                  </span>
                  <h3 className="text-sm font-bold text-stone-800">
                    {questions[currentIdx]}
                  </h3>
                </div>
                <span className="shrink-0 rounded-xl bg-blue-600 px-4 py-1.5 text-sm font-bold text-white">
                  Score: {evaluation.score}/10
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-200">
                  <div className="text-xs font-bold text-emerald-700 uppercase">
                    Strengths
                  </div>
                  <ul className="mt-2 list-disc pl-4 text-xs text-emerald-900 space-y-1">
                    {evaluation.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-orange-50 p-4 border border-orange-200">
                  <div className="text-xs font-bold text-orange-700 uppercase">
                    Improvements
                  </div>
                  <ul className="mt-2 list-disc pl-4 text-xs text-orange-900 space-y-1">
                    {evaluation.improvements.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="rounded-xl bg-stone-50 p-4 border border-stone-200 text-xs text-stone-700">
                <strong>Ideal Answer Summary:</strong>{" "}
                {evaluation.ideal_answer_summary}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </main>
  );
}
