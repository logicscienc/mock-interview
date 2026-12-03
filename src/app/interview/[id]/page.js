"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/Shell";
import Spinner from "@/components/Spinner";

const STATUS_STYLES = {
  Ready: "bg-stone-100 text-stone-700",
  Speaking: "bg-orange-100 text-orange-800",
  Listening: "bg-green-100 text-green-800",
  Processing: "bg-amber-100 text-amber-800",
};

const PRIMARY_BTN =
  "rounded-lg bg-orange-700 px-4 py-3 font-semibold text-white enabled:hover:bg-orange-800 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500";

const MIC_BLOCKED =
  "Microphone access was blocked. Click the lock icon in the address bar, allow the microphone, then try again. You can also type your answer.";

const MIC_ERRORS = {
  "not-allowed": MIC_BLOCKED,
  "service-not-allowed": MIC_BLOCKED,
  "audio-capture":
    "No microphone was found. Connect one and try again, or type your answer.",
  network:
    "The speech service could not be reached. Check your internet connection and try again, or type your answer.",
  "no-speech":
    "We didn't hear anything. Check your microphone and try again, or type your answer.",
};

function getRecognitionClass() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function subscribeOnline(callback) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function subscribeNothing() {
  return () => {};
}

export default function InterviewPage() {
  const { id } = useParams();

  const [session, setSession] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [pendingFinish, setPendingFinish] = useState(false);

  const [status, setStatus] = useState("Ready");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [notice, setNotice] = useState("");

  // Browser checks (read from the browser, not stored in state)
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );
  const voiceSupported = useSyncExternalStore(
    subscribeNothing,
    () => Boolean(getRecognitionClass()),
    () => true
  );
  const ttsSupported = useSyncExternalStore(
    subscribeNothing,
    () => "speechSynthesis" in window,
    () => true
  );

  const recognitionRef = useRef(null);
  const transcriptRef = useRef("");
  const busyRef = useRef(false); // blocks duplicate submissions
  const speakTokenRef = useRef(0);

  // ---------- Load the session (works after a refresh too) ----------
  useEffect(() => {
    let cancelled = false;

    fetch(`/api/sessions/${id}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;

        if (!res.ok) {
          setLoadError(data.error || "Could not load the interview.");
          return;
        }
        const s = data.session;

        // Every question is done but the session was never ended
        if (s.status === "IN_PROGRESS" && s.currentIndex >= s.questions.length) {
          await fetch(`/api/sessions/${id}/end`, { method: "POST" }).catch(
            () => {}
          );
        }
        if (cancelled) return;

        setSession(s);
        setIndex(s.currentIndex);
        if (s.status !== "IN_PROGRESS" || s.currentIndex >= s.questions.length) {
          setFinished(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Network problem. Check your connection and try again.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  // ---------- Clean up voice when leaving the page ----------
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.abort();
    };
  }, []);

  // ---------- Text to speech ----------
  const stopSpeaking = useCallback(() => {
    speakTokenRef.current += 1; // old speech callbacks are now ignored
    window.speechSynthesis?.cancel();
  }, []);

  const speak = useCallback((text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    const token = ++speakTokenRef.current;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    utterance.onstart = () => {
      if (speakTokenRef.current === token) setStatus("Speaking");
    };
    utterance.onend = () => {
      if (speakTokenRef.current === token) setStatus("Ready");
    };
    utterance.onerror = () => {
      if (speakTokenRef.current === token) setStatus("Ready");
    };
    window.speechSynthesis.speak(utterance);
  }, []);

  const question = session ? session.questions[index] : undefined;
  const questionText = question ? question.text : "";

  // Read each new question aloud
  useEffect(() => {
    if (started && !finished && questionText) speak(questionText);
  }, [started, finished, questionText, speak]);

  // ---------- Speech to text ----------
  function resetAnswer() {
    transcriptRef.current = "";
    setTranscript("");
    setInterim("");
    setNotice("");
  }

  function startListening() {
    if (busyRef.current || recognitionRef.current) return;
    const Recognition = getRecognitionClass();
    if (!Recognition) return;

    stopSpeaking();
    setNotice("");

    const rec = new Recognition();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onstart = () => setStatus("Listening");

    rec.onresult = (event) => {
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          transcriptRef.current = (transcriptRef.current + " " + text).trim();
        } else {
          interimText += text;
        }
      }
      setTranscript(transcriptRef.current);
      setInterim(interimText);
    };

    rec.onerror = (event) => {
      if (event.error === "aborted") return;
      setNotice(
        MIC_ERRORS[event.error] ||
          "Speech recognition failed. You can type your answer instead."
      );
    };

    // The browser stops listening after silence. Text captured so far is kept.
    rec.onend = () => {
      setInterim("");
      setStatus((s) => (s === "Processing" ? s : "Ready"));
      if (recognitionRef.current === rec) recognitionRef.current = null;
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      recognitionRef.current = null;
      setNotice("Could not start the microphone. Please try again.");
    }
  }

  function stopListening() {
    recognitionRef.current?.stop();
  }

  // ---------- Talking to the API ----------
  async function callApi(path, body) {
    try {
      const res = await fetch(`/api/sessions/${id}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || "Something went wrong." };
      }
      return { ok: true };
    } catch {
      return {
        ok: false,
        error:
          "Network problem. Your answer is still on this page. Check your connection and try again.",
      };
    }
  }

  async function finish() {
    setStatus("Processing");
    const result = await callApi("end");
    if (!result.ok) {
      setPendingFinish(true);
      setNotice(result.error);
      setStatus("Ready");
      return;
    }
    stopSpeaking();
    setPendingFinish(false);
    setStatus("Ready");
    setFinished(true);
  }

  async function advance() {
    const isLast = index + 1 >= session.questions.length;
    if (isLast) {
      await finish();
      return;
    }
    resetAnswer();
    setStatus("Ready");
    setIndex((i) => i + 1);
  }

  // ---------- Button handlers ----------
  async function handleSubmit() {
    if (busyRef.current) return;
    busyRef.current = true;
    setStatus("Processing");
    setNotice("");
    stopSpeaking();

    try {
      // Let the last spoken words become final text
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        await new Promise((resolve) => setTimeout(resolve, 600));
      }

      const text = transcriptRef.current.trim();
      if (!text) {
        setNotice(
          "Your answer is empty. Speak or type something first, or use Skip."
        );
        setStatus("Ready");
        return;
      }

      const result = await callApi("answer", {
        questionId: question.id,
        transcript: text,
      });
      if (!result.ok) {
        setNotice(result.error);
        setStatus("Ready");
        return;
      }
      await advance();
    } finally {
      busyRef.current = false;
    }
  }

  async function handleSkip() {
    if (busyRef.current) return;
    busyRef.current = true;
    setStatus("Processing");
    setNotice("");
    stopSpeaking();
    recognitionRef.current?.abort();

    try {
      const result = await callApi("skip", { questionId: question.id });
      if (!result.ok) {
        setNotice(result.error);
        setStatus("Ready");
        return;
      }
      await advance();
    } finally {
      busyRef.current = false;
    }
  }

  async function handleEnd() {
    if (busyRef.current) return;
    if (
      !window.confirm(
        "End the interview now? Unanswered questions will be skipped."
      )
    ) {
      return;
    }
    busyRef.current = true;
    stopSpeaking();
    recognitionRef.current?.abort();
    try {
      await finish();
    } finally {
      busyRef.current = false;
    }
  }

  async function handleRetryFinish() {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      await finish();
    } finally {
      busyRef.current = false;
    }
  }

  // ---------- Screens ----------
  if (loadError) {
    return (
      <Shell>
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"
        >
          <p>{loadError}</p>
          <button
            onClick={() => {
              setLoadError("");
              setAttempt((n) => n + 1);
            }}
            className="mt-2 font-medium underline"
          >
            Try again
          </button>
        </div>
      </Shell>
    );
  }

  if (!session) {
    return (
      <Shell>
        <div className="flex justify-center py-20">
  <Spinner label="Loading your interview" size={32} />
</div>
      </Shell>
    );
  }

  if (finished) {
    return (
      <Shell>
        <div className="rounded-lg border border-stone-200 bg-white p-6 text-center">
          <h1 className="text-2xl font-bold">Interview complete</h1>
          <p className="mt-2 text-stone-600">
            Your answers are saved. Open the report to see your feedback.
          </p>
          <Link
            href={`/report/${id}`}
            className={`${PRIMARY_BTN} mt-4 inline-block`}
          >
            View report
          </Link>
          <div className="mt-3">
            <Link href="/" className="text-sm text-stone-600 underline">
              Start a new interview
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (!started) {
    return (
      <Shell>
        <div className="rounded-lg border border-stone-200 bg-white p-6">
          <h1 className="text-2xl font-bold">
            {index === 0 ? "Ready to begin?" : "Welcome back"}
          </h1>
          <p className="mt-2 text-stone-600">
            Question {index + 1} of {session.questions.length}. Turn your
            speakers on. Your browser will ask for microphone access when you
            start answering.
          </p>
          {!voiceSupported && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Voice input works in Chrome or Edge. In this browser you can
              still type your answers.
            </p>
          )}
          <button
            onClick={() => setStarted(true)}
            className={`${PRIMARY_BTN} mt-4 w-full`}
          >
            {index === 0 ? "Begin interview" : "Resume interview"}
          </button>
        </div>
      </Shell>
    );
  }

  const total = session.questions.length;
  const isProcessing = status === "Processing";
  const isListening = status === "Listening";

  return (
    <Shell>
      {!online && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          You are offline. Your answer stays on this page. Reconnect, then
          submit.
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-stone-600">
          Question {index + 1} of {total}
        </p>
        <span
          aria-live="polite"
          className={`rounded-full px-3 py-1 text-sm font-medium ${STATUS_STYLES[status]}`}
        >
          {status}
        </span>
      </div>

      <div
        className="mt-2 h-2 w-full rounded-full bg-stone-200"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={index}
      >
        <div
          className="h-2 rounded-full bg-orange-700"
          style={{ width: `${(index / total) * 100}%` }}
        />
      </div>

      <section className="mt-6 rounded-lg border border-stone-200 bg-white p-5">
        <p className="text-xs uppercase tracking-wide text-stone-500">
          {question.topic} · {question.difficulty.toLowerCase()}
        </p>
        <h1 className="mt-2 text-xl font-semibold">{question.text}</h1>
        <button
          onClick={() => speak(question.text)}
          disabled={isProcessing || isListening}
          className="mt-3 text-sm font-medium text-orange-800 underline disabled:text-stone-400"
        >
          Repeat question
        </button>
      </section>

      {!ttsSupported && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Your browser cannot read questions aloud. Please read the question on
          screen.
        </div>
      )}

      {notice && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          {notice}
        </div>
      )}

      <section className="mt-6">
        <label htmlFor="transcript" className="font-semibold">
          Your answer
        </label>
        <p className="text-sm text-stone-600">
          {voiceSupported
            ? "Speak and your words appear here. You can also type or fix the text before submitting."
            : "Type your answer here."}
        </p>
        <textarea
          id="transcript"
          rows={6}
          value={transcript}
          readOnly={isListening || isProcessing}
          onChange={(e) => {
            transcriptRef.current = e.target.value;
            setTranscript(e.target.value);
          }}
          className="mt-2 w-full rounded-lg border border-stone-300 bg-white p-3 focus:border-orange-700"
          placeholder="Your answer will appear here..."
        />
        {interim && (
          <p className="mt-1 text-sm italic text-stone-500">{interim}</p>
        )}
      </section>

      {pendingFinish ? (
        <button
          onClick={handleRetryFinish}
          disabled={isProcessing}
          className={`${PRIMARY_BTN} mt-4 w-full`}
        >
          {isProcessing ? "Finishing..." : "Finish interview"}
        </button>
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          {voiceSupported && (
            <button
              onClick={isListening ? stopListening : startListening}
              disabled={isProcessing}
              className={`rounded-lg px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 ${
                isListening
                  ? "bg-red-700 enabled:hover:bg-red-800"
                  : "bg-green-700 enabled:hover:bg-green-800"
              }`}
            >
              {isListening
                ? "Stop"
                : transcript
                ? "Continue answering"
                : "Start answering"}
            </button>
          )}
          <button
            onClick={handleSubmit}
            disabled={isProcessing || !transcript.trim()}
            className={PRIMARY_BTN}
          >
            {isProcessing ? "Saving..." : "Submit answer"}
          </button>
          <button
            onClick={handleSkip}
            disabled={isProcessing}
            className="rounded-lg border border-stone-300 bg-white px-4 py-3 font-semibold enabled:hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
          >
            Skip
          </button>
        </div>
      )}

      <div className="mt-8 border-t border-stone-200 pt-4">
        <button
          onClick={handleEnd}
          disabled={isProcessing}
          className="text-sm font-medium text-red-700 underline disabled:text-stone-400"
        >
          End interview
        </button>
      </div>
    </Shell>
  );
}