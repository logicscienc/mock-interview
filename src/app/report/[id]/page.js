"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/Shell";
import Spinner from "@/components/Spinner";

const PRIMARY_BTN =
  "rounded-lg bg-orange-700 px-4 py-3 font-semibold text-white hover:bg-orange-800";

const CRITERIA = [
  {
    key: "technicalScore",
    label: "Technical accuracy",
    help: "Are the facts and claims correct?",
  },
  {
    key: "depthScore",
    label: "Depth",
    help: "Does it go beyond a definition, with reasoning or examples?",
  },
  {
    key: "clarityScore",
    label: "Clarity",
    help: "Is it easy to follow and well organised?",
  },
  {
    key: "relevanceScore",
    label: "Relevance",
    help: "Does it answer the question that was asked?",
  },
  {
    key: "communicationScore",
    label: "Communication",
    help: "Is it professional, confident and well structured?",
  },
];

// Shared by both runs of the effect in React Strict Mode (development),
// so the evaluation is only started once.
const evaluationRequests = new Map();

function requestEvaluation(id) {
  if (!evaluationRequests.has(id)) {
    const request = fetch(`/api/sessions/${id}/evaluate`, { method: "POST" })
      .then(async (res) => ({
        ok: res.ok,
        data: await res.json().catch(() => ({})),
      }))
      .finally(() => evaluationRequests.delete(id));
    evaluationRequests.set(id, request);
  }
  return evaluationRequests.get(id);
}

function scoreBand(score) {
  if (score >= 80) return { label: "Strong", style: "text-green-700" };
  if (score >= 60) return { label: "Good", style: "text-amber-700" };
  return { label: "Needs work", style: "text-red-700" };
}

export default function ReportPage() {
  const { id } = useParams();

  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [retryNeeded, setRetryNeeded] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const getSession = () =>
      fetch(`/api/sessions/${id}`).then(async (res) => ({
        ok: res.ok,
        data: await res.json().catch(() => ({})),
      }));

    getSession()
      .then(async (first) => {
        if (cancelled) return;
        if (!first.ok) {
          setError(first.data.error || "Could not load the report.");
          return;
        }

        let s = first.data.session;

        // The interview ended but the report was not generated yet
        if (s.status === "EVALUATING") {
          setSession(s);
          const evaluation = await requestEvaluation(id);
          if (cancelled) return;

          if (!evaluation.ok) {
            setError(
              evaluation.data.error || "Evaluation failed. Please try again."
            );
            return;
          }
          if (evaluation.data.status !== "COMPLETED") {
            setRetryNeeded(true);
            return;
          }

          const again = await getSession();
          if (cancelled) return;
          if (!again.ok) {
            setError(again.data.error || "Could not load the report.");
            return;
          }
          s = again.data.session;
        }

        setSession(s);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Network problem. Check your connection and try again.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  function retry() {
    setError("");
    setRetryNeeded(false);
    setAttempt((n) => n + 1);
  }

  // ---------- Screens before the report is ready ----------
  if (error) {
    return (
      <Shell>
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"
        >
          <p>{error}</p>
          <button onClick={retry} className="mt-2 font-medium underline">
            Try again
          </button>
          <div className="mt-3">
            <Link href="/" className="text-sm underline">
              Back to home
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (!session) {
    return (
      <Shell>
        <div className="flex justify-center py-20">
  <Spinner label="Loading your report" size={32} />
</div>
      </Shell>
    );
  }

  if (session.status === "IN_PROGRESS") {
    return (
      <Shell>
        <div className="rounded-lg border border-stone-200 bg-white p-6">
          <h1 className="text-xl font-bold">
            This interview is not finished yet
          </h1>
          <p className="mt-2 text-stone-600">
            Finish or end the interview to see your report.
          </p>
          <Link
            href={`/interview/${id}`}
            className={`${PRIMARY_BTN} mt-4 inline-block`}
          >
            Continue interview
          </Link>
        </div>
      </Shell>
    );
  }

  if (session.status === "EVALUATING") {
    if (retryNeeded) {
      return (
        <Shell>
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-amber-900"
          >
            <h1 className="text-lg font-bold">The report is not ready yet</h1>
            <p className="mt-1">
              The AI service did not respond in time. Your answers are saved,
              so nothing is lost.
            </p>
            <button onClick={retry} className={`${PRIMARY_BTN} mt-3`}>
              Try again
            </button>
          </div>
        </Shell>
      );
    }
    return (
      <Shell>
        <div
          className="rounded-lg border border-stone-200 bg-white p-6"
          aria-live="polite"
        >
          <div className="flex items-center gap-3">
  <Spinner label="Evaluating" size={24} />
  <h1 className="text-xl font-bold">Evaluating your answers...</h1>
</div>
          <p className="mt-2 text-stone-600">
            This can take up to a minute. Please keep this page open.
          </p>
        </div>
      </Shell>
    );
  }

  // ---------- The report ----------
  const questions = session.questions;
  const answeredCount = questions.filter((q) => q.answer).length;
  const skippedCount = questions.length - answeredCount;
  const unreliableCount = questions.filter(
    (q) => q.answer && !q.answer.isReliable
  ).length;
  const hasScore = session.overallScore !== null;
  const band = hasScore ? scoreBand(session.overallScore) : null;

  return (
    <Shell>
      <h1 className="text-3xl font-bold">Interview report</h1>
      <p className="mt-1 text-sm text-stone-600">
        {session.topics.join(", ")} · {session.difficulty.toLowerCase()}
        {session.completedAt &&
          ` · ${new Date(session.completedAt).toLocaleString()}`}
      </p>

      {/* Overall */}
      <section className="mt-6 rounded-lg border border-stone-200 bg-white p-5">
        <div className="flex items-center gap-5">
          <div className="text-center">
            {hasScore ? (
              <>
                <p className={`text-5xl font-bold ${band.style}`}>
                  {Math.round(session.overallScore)}
                </p>
                <p className="text-sm text-stone-500">out of 100</p>
              </>
            ) : (
              <p className="text-lg font-semibold text-stone-500">Not scored</p>
            )}
          </div>
          <div>
            {hasScore && (
              <p className={`font-semibold ${band.style}`}>{band.label}</p>
            )}
            <p className="text-sm text-stone-600">
              {answeredCount} answered · {skippedCount} skipped
              {unreliableCount > 0 && ` · ${unreliableCount} not scored`}
            </p>
          </div>
        </div>
        <p className="mt-4">{session.summary}</p>
      </section>

      {(session.strengths.length > 0 || session.improvements.length > 0) && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <section className="rounded-lg border border-green-200 bg-green-50 p-4">
            <h2 className="font-semibold text-green-900">Strengths</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-green-900">
              {session.strengths.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
          <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <h2 className="font-semibold text-amber-900">Areas to improve</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
              {session.improvements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* How scoring works */}
      <section className="mt-4 rounded-lg border border-stone-200 bg-white p-4">
        <h2 className="font-semibold">How scoring works</h2>
        <p className="mt-1 text-sm text-stone-600">
          Each answer is scored from 0 to 10 on five criteria. The answer score
          is their average, shown out of 100. The overall score is the average
          of all answers that could be scored.
        </p>
        <ul className="mt-2 space-y-1 text-sm">
          {CRITERIA.map((c) => (
            <li key={c.key}>
              <span className="font-medium">{c.label}:</span> {c.help}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-stone-600">
          Answers under 15 words, or that are unclear or garbled, are not
          scored, because a score would not be reliable. Answers are captured
          by speech recognition, so small transcription errors are possible.
          This is an automated AI estimate to help you practise, not a hiring
          decision.
        </p>
      </section>

      {/* Per question */}
      <h2 className="mt-8 text-xl font-bold">Question by question</h2>
      <div className="mt-3 space-y-4">
        {questions.map((q) => (
          <article
            key={q.id}
            className="rounded-lg border border-stone-200 bg-white p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs uppercase tracking-wide text-stone-500">
                Question {q.orderIndex + 1} · {q.topic} ·{" "}
                {q.difficulty.toLowerCase()}
              </p>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                  q.answer
                    ? "bg-orange-100 text-orange-800"
                    : "bg-stone-100 text-stone-700"
                }`}
              >
                {q.answer ? "Answered" : "Skipped"}
              </span>
            </div>
            <h3 className="mt-2 font-semibold">{q.text}</h3>

            {q.answer ? (
              <>
                <p className="mt-3 text-xs font-medium uppercase text-stone-500">
                  Your answer (transcript)
                </p>
                <blockquote className="mt-1 border-l-4 border-stone-200 pl-3 text-sm text-stone-700">
                  {q.answer.transcript}
                </blockquote>

                {q.answer.isReliable && q.answer.overallScore !== null ? (
                  <div className="mt-4">
                    <p className="font-semibold">
                      Score: {q.answer.overallScore}/100
                    </p>
                    <div className="mt-2 space-y-2">
                      {CRITERIA.map((c) => (
                        <ScoreBar
                          key={c.key}
                          label={c.label}
                          value={q.answer[c.key] ?? 0}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-900">
                    Could not be evaluated reliably, so no score was given.
                  </p>
                )}

                {q.answer.feedback && (
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">Feedback: </span>
                    {q.answer.feedback}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-3 text-sm text-stone-500">
                You skipped this question.
              </p>
            )}
          </article>
        ))}
      </div>

      <div className="mt-8">
        <Link href="/" className={`${PRIMARY_BTN} inline-block`}>
          Start a new interview
        </Link>
      </div>
    </Shell>
  );
}

function ScoreBar({ label, value }) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-medium">{value}/10</span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-stone-200" aria-hidden="true">
        <div
          className="h-2 rounded-full bg-orange-600"
          style={{ width: `${value * 10}%` }}
        />
      </div>
    </div>
  );
}