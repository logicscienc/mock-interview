"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];
const COUNTS = [3, 5, 8, 10];

export default function SetupPage() {
  const router = useRouter();

  const [topics, setTopics] = useState([]);
  const [selected, setSelected] = useState([]);
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [questionCount, setQuestionCount] = useState(5);

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Load available topics (re-runs when "Try again" is clicked)
  useEffect(() => {
    let cancelled = false;

    fetch("/api/topics")
      .then((res) => {
        if (!res.ok) throw new Error("Request failed");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setTopics(data.topics);
        setError("");
      })
      .catch(() => {
        if (cancelled) return;
        setError("Could not load topics. Check your connection and try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function retryLoading() {
    setLoading(true);
    setError("");
    setAttempt((n) => n + 1);
  }

  function toggleTopic(topic) {
    setSelected((current) =>
      current.includes(topic)
        ? current.filter((t) => t !== topic)
        : [...current, topic]
    );
  }

  async function startInterview() {
    if (starting || selected.length === 0) return; // blocks double clicks
    setStarting(true);
    setError("");

    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topics: selected,
          difficulty,
          questionCount,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not start the interview.");
        setStarting(false);
        return;
      }

      router.push(`/interview/${data.sessionId}`);
    } catch {
      setError("Network problem. Please check your connection and try again.");
      setStarting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-bold">AI Mock Interview</h1>
        <p className="mt-2 text-gray-600">
          A voice interviewer asks you questions. You answer out loud, and you
          get a feedback report at the end.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"
          >
            <p>{error}</p>
            {topics.length === 0 && (
              <button
                onClick={retryLoading}
                className="mt-2 font-medium underline"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {/* 1. Topics */}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">1. Choose topics</h2>
          <p className="text-sm text-gray-600">You can select more than one.</p>

          {loading ? (
            <p className="mt-3 text-gray-500">Loading topics...</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {topics.map((topic) => {
                const active = selected.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTopic(topic)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium ${
                      active
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-gray-300 bg-white hover:border-blue-400"
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. Difficulty */}
        <section className="mt-8">
          <h2 className="text-lg font-semibold">2. Difficulty</h2>
          <div className="mt-3 flex gap-2">
            {DIFFICULTIES.map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={difficulty === level}
                onClick={() => setDifficulty(level)}
                className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                  difficulty === level
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-gray-300 bg-white hover:border-blue-400"
                }`}
              >
                {level.charAt(0) + level.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </section>

        {/* 3. Number of questions */}
        <section className="mt-8">
          <label htmlFor="count" className="text-lg font-semibold">
            3. Number of questions
          </label>
          <div className="mt-3">
            <select
              id="count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2"
            >
              {COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n} questions
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Summary */}
        <section className="mt-8 rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Interview summary</h2>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex gap-2">
              <dt className="w-28 text-gray-500">Topics</dt>
              <dd>{selected.length > 0 ? selected.join(", ") : "None selected"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-28 text-gray-500">Difficulty</dt>
              <dd>{difficulty.charAt(0) + difficulty.slice(1).toLowerCase()}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-28 text-gray-500">Questions</dt>
              <dd>{questionCount}</dd>
            </div>
          </dl>
        </section>

        <button
          type="button"
          onClick={startInterview}
          disabled={starting || selected.length === 0}
          className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {starting ? "Starting..." : "Start interview"}
        </button>

        {selected.length === 0 && !loading && (
          <p className="mt-2 text-center text-sm text-gray-500">
            Select at least one topic to start.
          </p>
        )}
      </main>
    </div>
  );
}
