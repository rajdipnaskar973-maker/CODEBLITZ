import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound, Maximize2, ShieldAlert } from "lucide-react";
import api from "../api/client";
import Navbar from "../components/Navbar";

export default function BatchExamJoin() {
  const [searchParams] = useSearchParams();
  const [input, setInput] = useState(searchParams.get("code") || "");
  const [exam, setExam] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const resolveExam = async (val) => {
    if (!val.trim()) return;
    setError("");
    setLoading(true);
    try {
      const res = await api.get("/api/batch-exams/resolve", {
        params: { input: val.trim() },
      });
      setExam(res.data);
    } catch (err) {
      setExam(null);
      setError(err.response?.data?.detail || "Batch exam not found.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get("code");
    if (initial) {
      resolveExam(initial);
    }
  }, [searchParams]);

  const handleStart = async () => {
    if (!exam) return;
    setError("");
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }
      const res = await api.post(`/api/batch-exams/${exam.id}/start`);
      navigate(`/exam/${res.data.attempt_id}`, { state: { attemptData: res.data } });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to start this batch exam.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[#2563EB]" />
            <h1 className="text-2xl font-bold text-[#111827]">Join Batch Exam</h1>
          </div>
          <p className="mt-1.5 text-sm text-[#6B7280]">
            Paste your teacher&apos;s WhatsApp invite link or enter the <span className="font-mono">BATCH-XXXX</span> code.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              resolveExam(input);
            }}
            className="mt-5 flex gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="BATCH-7K9P or https://..."
              className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-4 py-2.5 font-mono text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F2937]"
            >
              {loading ? "..." : "Find"}
            </button>
          </form>

          {error && (
            <div className="mt-4 rounded-xl border border-[#DC2626]/20 bg-[#DC2626]/5 px-4 py-3 text-xs font-medium text-[#DC2626]">
              {error}
            </div>
          )}

          {exam && (
            <div className="mt-6 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-5">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-[#2563EB]/10 px-2.5 py-1 font-mono text-xs font-bold text-[#2563EB]">
                  {exam.join_code}
                </span>
                <span className="font-mono text-xs text-[#6B7280]">
                  {exam.question_count} Questions · {exam.duration_minutes} min
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-[#111827]">{exam.title}</h2>
              <p className="mt-1 text-xs text-[#6B7280]">Hosted by {exam.teacher_name}</p>

              <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#DC2626]/20 bg-white p-3 text-xs text-[#374151]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <span>
                  Proctoring-lite active: Fullscreen mode, right-click/copy disabled, and{" "}
                  <strong>max {exam.max_tab_switches} tab switches</strong> before auto-submit.
                </span>
              </div>

              <button
                onClick={handleStart}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] py-3 text-sm font-semibold text-white transition hover:bg-[#047857]"
              >
                <Maximize2 className="h-4 w-4" />
                Launch Fullscreen Exam
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
