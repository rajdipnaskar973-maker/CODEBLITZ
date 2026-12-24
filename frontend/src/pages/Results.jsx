import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Sparkles, XCircle } from "lucide-react";
import api from "../api/client";
import Navbar from "../components/Navbar";

export default function Results() {
  const { attemptId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [result, setResult] = useState(location.state?.result || null);

  useEffect(() => {
    if (!result) {
      api
        .get(`/api/attempts/${attemptId}/result`)
        .then((res) => setResult(res.data))
        .catch(() => {});
    }
  }, [attemptId, result]);

  if (!result) {
    return (
      <div className="min-h-screen bg-[#F7F7F5]">
        <Navbar />
        <div className="p-12 text-center text-sm text-[#6B7280]">Loading results...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <button
          onClick={() => navigate("/student")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Student Dashboard
        </button>

        {/* Score Summary */}
        <div className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-semibold uppercase text-[#6B7280]">
                {result.round_type} · {result.status}
              </span>
              <h1 className="mt-1 text-3xl font-extrabold text-[#111827]">
                {result.percentage}% Score
              </h1>
              <p className="mt-1 font-mono text-sm text-[#6B7280]">
                {result.total_score} / {result.max_score} marks · Tab switches: {result.tab_switch_count}
              </p>
            </div>
            {result.delta_vs_previous !== null && result.delta_vs_previous !== undefined && (
              <span
                className={`rounded-xl px-4 py-2 font-mono text-sm font-bold ${
                  result.delta_vs_previous >= 0
                    ? "bg-[#059669]/10 text-[#059669]"
                    : "bg-[#DC2626]/10 text-[#DC2626]"
                }`}
              >
                {result.delta_vs_previous >= 0
                  ? `+${result.delta_vs_previous}%`
                  : `${result.delta_vs_previous}%`}{" "}
                vs last
              </span>
            )}
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#2563EB]/20 bg-[#2563EB]/5 p-4 text-sm text-[#111827]">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <p>{result.ai_summary}</p>
          </div>
        </div>

        {/* Question Review */}
        <div className="mt-6 space-y-4">
          {result.answers.map((ans, idx) => (
            <div key={ans.question_id} className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-[#111827]">
                  <span className="font-mono text-[#6B7280]">Q{idx + 1}. </span>
                  {ans.prompt}
                </p>
                {ans.is_correct ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-[#DC2626]" />
                )}
              </div>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-lg bg-[#F7F7F5] p-2.5">
                  <span className="font-semibold text-[#6B7280]">Your Answer: </span>
                  <span className="font-mono text-[#111827]">
                    {ans.selected_option || (ans.submitted_code ? "[Code Submitted]" : "—")}
                  </span>
                </div>
                <div className="rounded-lg bg-[#059669]/5 p-2.5">
                  <span className="font-semibold text-[#059669]">Expected: </span>
                  <span className="font-mono text-[#111827]">{ans.correct_answer}</span>
                </div>
              </div>
              {ans.explanation && (
                <p className="mt-2.5 text-xs text-[#6B7280]">{ans.explanation}</p>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
