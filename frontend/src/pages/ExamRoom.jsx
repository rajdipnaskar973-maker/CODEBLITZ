import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, Clock, Play, Send } from "lucide-react";
import api from "../api/client";

export default function ExamRoom() {
  const { attemptId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const attemptData = location.state?.attemptData;
  const questions = attemptData?.questions || [];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [tabSwitches, setTabSwitches] = useState(attemptData?.tab_switch_count || 0);
  const [warningBanner, setWarningBanner] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (!attemptData?.expires_at) return 900;
    return Math.max(0, Math.floor((new Date(attemptData.expires_at).getTime() - Date.now()) / 1000));
  });
  const [runOutput, setRunOutput] = useState(null);
  const [runningCode, setRunningCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  const maxSwitches = attemptData?.max_tab_switches ?? 3;

  const handleSubmit = async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const payloadAnswers = questions.map((q) => {
        const ans = answers[q.id] || {};
        return {
          question_id: q.id,
          selected_option: ans.selected_option || null,
          submitted_code: ans.submitted_code ?? q.starter_code ?? null,
          language: q.language || null,
        };
      });
      const res = await api.post(`/api/attempts/${attemptId}/submit`, {
        answers: payloadAnswers,
      });
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      navigate(`/results/${attemptId}`, { state: { result: res.data } });
    } catch {
      submittedRef.current = false;
      setSubmitting(false);
    }
  };

  // Countdown timer synced to backend expires_at
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Proctoring-lite: visibilitychange & blur detection
  useEffect(() => {
    let lastLogged = 0;
    const recordSwitch = async () => {
      const now = Date.now();
      if (submittedRef.current || now - lastLogged < 1500) return;
      lastLogged = now;
      try {
        const res = await api.post(`/api/attempts/${attemptId}/tab-switch`);
        setTabSwitches(res.data.tab_switch_count);
        setWarningBanner(
          `Tab switch detected (${res.data.tab_switch_count}/${res.data.max_tab_switches}). Stay inside the exam window.`
        );
        if (res.data.auto_submitted) {
          submittedRef.current = true;
          navigate(`/results/${attemptId}`);
        }
      } catch {
        // ignore network hiccup
      }
    };

    const onVisibility = () => {
      if (document.hidden) recordSwitch();
    };
    const onBlur = () => recordSwitch();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
    };
  }, [attemptId, navigate]);

  if (!attemptData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] p-6">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
          <p className="text-sm text-[#6B7280]">Exam session state not found.</p>
          <button
            onClick={() => navigate("/student")}
            className="mt-4 rounded-xl bg-[#111827] px-5 py-2 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const handleRunCode = async () => {
    if (!currentQ) return;
    setRunningCode(true);
    try {
      const code = answers[currentQ.id]?.submitted_code ?? currentQ.starter_code ?? "";
      const res = await api.post("/api/code/run", {
        language: currentQ.language || "python",
        source_code: code,
        stdin: "",
      });
      setRunOutput(res.data);
    } finally {
      setRunningCode(false);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col bg-[#F7F7F5] select-none"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
    >
      {/* Exam Top Bar */}
      <header className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-6 py-3">
        <div>
          <span className="font-mono text-xs font-bold text-[#2563EB]">CODEBUILTZ EXAM</span>
          <h1 className="text-sm font-bold text-[#111827]">{attemptData.title}</h1>
        </div>

        <div className="flex items-center gap-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold ${
              tabSwitches > 0
                ? "bg-[#DC2626]/10 text-[#DC2626]"
                : "bg-[#F7F7F5] text-[#6B7280] border border-[#E5E7EB]"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Warnings: {tabSwitches}/{maxSwitches}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#111827] px-3.5 py-1.5 font-mono text-sm font-bold text-white">
            <Clock className="h-4 w-4 text-[#34D399]" />
            {mins}:{secs}
          </span>

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#047857]"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? "Submitting..." : "Submit Exam"}
          </button>
        </div>
      </header>

      {warningBanner && (
        <div className="bg-[#DC2626] px-6 py-2 text-center text-xs font-semibold text-white">
          {warningBanner}
        </div>
      )}

      {/* Split-Screen Workspace */}
      {currentQ && (
        <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 p-6 lg:grid-cols-2">
          {/* Left: Problem Prompt */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#6B7280]">
                  QUESTION {currentIndex + 1} OF {questions.length}
                </span>
                <span className="rounded-md bg-[#F7F7F5] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#111827] border border-[#E5E7EB]">
                  {currentQ.marks} {currentQ.marks === 1 ? "mark" : "marks"} · {currentQ.difficulty}
                </span>
              </div>
              <p className="mt-5 whitespace-pre-wrap text-base font-medium leading-relaxed text-[#111827]">
                {currentQ.prompt}
              </p>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-[#E5E7EB] pt-4">
              <button
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                disabled={currentIndex === 0}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-xs font-semibold text-[#111827] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                disabled={currentIndex === questions.length - 1}
                className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                Next Question
              </button>
            </div>
          </div>

          {/* Right: MCQ Options or Code Editor */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            {currentQ.round_type === "coding" ? (
              <div className="flex h-full flex-col">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase text-[#2563EB]">
                    Language: {currentQ.language || "python"}
                  </span>
                  <button
                    onClick={handleRunCode}
                    disabled={runningCode}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Play className="h-3.5 w-3.5 text-[#34D399]" />
                    {runningCode ? "Running..." : "Run Code"}
                  </button>
                </div>
                <textarea
                  rows={12}
                  value={answers[currentQ.id]?.submitted_code ?? currentQ.starter_code ?? ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQ.id]: { ...prev[currentQ.id], submitted_code: e.target.value },
                    }))
                  }
                  className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#111827] p-4 font-mono text-xs leading-relaxed text-[#F9FAFB] focus:outline-none select-text"
                />
                {runOutput && (
                  <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-3 font-mono text-xs">
                    <div className="font-semibold text-[#111827]">Status: {runOutput.status}</div>
                    {runOutput.stdout && <pre className="mt-1 whitespace-pre-wrap text-[#059669]">{runOutput.stdout}</pre>}
                    {runOutput.stderr && <pre className="mt-1 whitespace-pre-wrap text-[#DC2626]">{runOutput.stderr}</pre>}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Select One Option
                </p>
                {(currentQ.options_json || []).map((opt, idx) => {
                  const selected = answers[currentQ.id]?.selected_option === opt;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQ.id]: { ...prev[currentQ.id], selected_option: opt },
                        }))
                      }
                      className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm font-medium transition ${
                        selected
                          ? "border-[#2563EB] bg-[#2563EB]/5 text-[#111827]"
                          : "border-[#E5E7EB] bg-[#F7F7F5] text-[#374151] hover:bg-white"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                          selected ? "bg-[#2563EB] text-white" : "bg-white border border-[#E5E7EB] text-[#6B7280]"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
