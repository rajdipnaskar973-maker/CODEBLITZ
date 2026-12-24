import { ArrowLeft, ShieldCheck, Terminal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function About() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        <div className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-6 w-6 text-[#2563EB]" />
            <h1 className="text-2xl font-bold text-[#111827]">About CodeBuiltz</h1>
          </div>
          <p className="text-sm leading-relaxed text-[#6B7280]">
            CodeBuiltz is an Interview & Batch Exam Prep Portal built with FastAPI, SQLAlchemy, React, Tailwind CSS, and Framer Motion. It unifies self-paced Aptitude, Technical CS, and multi-language Coding preparation with teacher-scheduled Batch Exams.
          </p>
          <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-4 text-xs text-[#374151]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
            <span>
              Proctoring-lite monitors fullscreen status, window focus, and tab switches server-side while keeping code execution sandboxed.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
