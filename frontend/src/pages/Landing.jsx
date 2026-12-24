import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  KeyRound,
  ShieldCheck,
  Terminal,
  Users,
} from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { BrandWordmark } from "../components/Navbar";

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [codeInput, setCodeInput] = useState("");
  const [resolving, setResolving] = useState(false);
  const [codeError, setCodeError] = useState("");

  const handleResolveCode = async (e) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setCodeError("");
    setResolving(true);
    try {
      const res = await api.get("/api/batch-exams/resolve", {
        params: { input: codeInput.trim() },
      });
      const target = `/batch-exam?code=${encodeURIComponent(res.data.join_code)}`;
      if (user) {
        navigate(target);
      } else {
        navigate(`/login?role=student&redirect=${encodeURIComponent(target)}`);
      }
    } catch (err) {
      setCodeError(err.response?.data?.detail || "Could not find an active Batch Exam for that code or link.");
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="min-h-screen bg-grid-paper flex flex-col">
      {/* Top bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <BrandWordmark size="lg" />
        <div className="flex items-center gap-3">
          {user ? (
            <button
              onClick={() => navigate(user.role === "teacher" ? "/teacher" : "/student")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111827] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1F2937]"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={() => navigate("/register")}
              className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#111827] transition hover:bg-[#F7F7F5]"
            >
              Create Account
            </button>
          )}
        </div>
      </header>

      {/* Main Hero */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1 text-xs font-semibold text-[#374151] shadow-2xs">
            <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
            Interview & Batch Exam Prep Portal
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#111827] sm:text-5xl">
            Master placements with{" "}
            <span className="text-[#2563EB]">CodeBuiltz</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-[#6B7280]">
            Practice Aptitude, Technical CS, and C / C++ / Java / Python coding rounds, or join proctored batch exams shared by your instructor.
          </p>
        </motion.div>

        {/* Two Role Cards */}
        <div className="mt-10 grid w-full gap-5 sm:grid-cols-2">
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            onClick={() => navigate(user?.role === "student" ? "/student" : "/login?role=student")}
            className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-7 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-[#2563EB]/50 hover:shadow-md"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
                <GraduationCap className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-xl font-bold text-[#111827]">Student Login</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                Train across Aptitude, Technical & Coding tracks, track your score trend, and take live Batch Exams.
              </p>
            </div>
            <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
              Enter Student Portal
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </motion.button>

          <motion.button
            type="button"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.14 }}
            onClick={() => navigate(user?.role === "teacher" ? "/teacher" : "/login?role=teacher")}
            className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-7 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-[#059669]/50 hover:shadow-md"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#059669]/10 text-[#059669]">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-xl font-bold text-[#111827]">Teacher Login</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                Build custom question sets, schedule Batch Exams with WhatsApp invite links, and monitor tab-switch flags.
              </p>
            </div>
            <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#059669]">
              Enter Teacher Studio
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </motion.button>
        </div>

        {/* Quick Batch Exam Code Bar */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.22 }}
          className="mt-8 w-full rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              <KeyRound className="h-3.5 w-3.5 text-[#2563EB]" />
              Jump Straight Into a Live Batch Exam
            </span>
            <span className="font-mono text-[11px] text-[#6B7280]">e.g. BATCH-7K9P</span>
          </div>
          <form onSubmit={handleResolveCode} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Paste Batch Exam code (BATCH-XXXX) or WhatsApp invite link..."
              className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-4 py-3 font-mono text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={resolving || !codeInput.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111827] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1F2937] disabled:opacity-50"
            >
              {resolving ? "Resolving..." : "Join Exam"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
          {codeError && (
            <p className="mt-2.5 text-xs font-medium text-[#DC2626]">{codeError}</p>
          )}
        </motion.div>

        {/* Subtle footer highlights */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-[#6B7280]">
          <span className="inline-flex items-center gap-1.5">
            <BookOpenCheck className="h-3.5 w-3.5 text-[#059669]" />
            Aptitude & Technical Tracks
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-[#2563EB]" />
            C · C++ · Java · Python
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#111827]" />
            Fullscreen Proctoring-Lite
          </span>
        </div>
      </main>
    </div>
  );
}
