import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Brain,
  Code2,
  Cpu,
  KeyRound,
  Play,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import StudentDrawer from "../components/StudentDrawer";

const LANGUAGES = [
  { id: "c", label: "C" },
  { id: "cpp", label: "C++" },
  { id: "java", label: "Java" },
  { id: "python", label: "Python" },
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState("python");
  const [topics, setTopics] = useState([]);
  const [stats, setStats] = useState(null);
  const [progress, setProgress] = useState([]);
  const [startingRound, setStartingRound] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/api/topics"),
      api.get("/api/student/stats"),
      api.get("/api/student/progress-graph"),
    ])
      .then(([topicsRes, statsRes, progRes]) => {
        setTopics(topicsRes.data);
        setStats(statsRes.data);
        setProgress(progRes.data);
      })
      .catch(() => {});
  }, []);

  const startPractice = async (roundType, topicId = null, language = null) => {
    setError("");
    setStartingRound(roundType);
    try {
      const res = await api.post("/api/attempts/practice/start", {
        round_type: roundType,
        topic_id: topicId,
        language,
        limit: 10,
      });
      navigate(`/exam/${res.data.attempt_id}`, { state: { attemptData: res.data } });
    } catch (err) {
      setError(err.response?.data?.detail || "No questions available for that selection yet.");
    } finally {
      setStartingRound("");
    }
  };

  const topicsByRound = (rt) => topics.filter((t) => t.round_type === rt);
  const delta = stats?.latest_delta;

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <Navbar onOpenDrawer={() => setDrawerOpen(true)} />
      <StudentDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        stats={stats}
        progress={progress}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Welcome Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              CodeBuiltz Student Workspace
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#111827]">
              Welcome back, {user?.full_name?.split(" ")[0]}
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Select a preparation track below or open your top-right menu for marks & performance graph.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {delta !== null && delta !== undefined && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-xs font-semibold ${
                  delta >= 0
                    ? "border-[#059669]/25 bg-[#059669]/10 text-[#059669]"
                    : "border-[#DC2626]/25 bg-[#DC2626]/10 text-[#DC2626]"
                }`}
              >
                {delta >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                {delta >= 0 ? `+${delta}%` : `${delta}%`} vs last
              </span>
            )}
            <button
              onClick={() => navigate("/batch-exam")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F2937]"
            >
              <KeyRound className="h-4 w-4 text-[#34D399]" />
              Join Batch Exam
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-[#DC2626]/20 bg-[#DC2626]/5 px-4 py-3 text-sm font-medium text-[#DC2626]">
            {error}
          </div>
        )}

        {/* Three Core Preparation Tracks */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {/* 1. Aptitude */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
                  <Brain className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-medium text-[#6B7280]">15 MIN</span>
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#111827]">Aptitude</h2>
              <p className="mt-1.5 text-sm text-[#6B7280]">
                Quantitative reasoning, probability, combinatorics, and speed-math drills.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {topicsByRound("aptitude").map((t) => (
                  <button
                    key={t.id}
                    onClick={() => startPractice("aptitude", t.id)}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F7F7F5] px-2.5 py-1 text-xs font-medium text-[#374151] transition hover:border-[#2563EB]/40 hover:bg-white"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => startPractice("aptitude")}
              disabled={startingRound === "aptitude"}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {startingRound === "aptitude" ? "Starting..." : "Start Aptitude Round"}
            </button>
          </motion.div>

          {/* 2. Technical */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#059669]/10 text-[#059669]">
                  <Cpu className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-medium text-[#6B7280]">15 MIN</span>
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#111827]">Technical</h2>
              <p className="mt-1.5 text-sm text-[#6B7280]">
                Core CS fundamentals: DBMS, SQL, Operating Systems, Networks & OOP.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {topicsByRound("technical").map((t) => (
                  <button
                    key={t.id}
                    onClick={() => startPractice("technical", t.id)}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F7F7F5] px-2.5 py-1 text-xs font-medium text-[#374151] transition hover:border-[#059669]/40 hover:bg-white"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => startPractice("technical")}
              disabled={startingRound === "technical"}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] py-2.5 text-sm font-semibold text-white transition hover:bg-[#047857] disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {startingRound === "technical" ? "Starting..." : "Start Technical Round"}
            </button>
          </motion.div>

          {/* 3. Code Preparation */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.16 }}
            className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#111827] text-white">
                  <Code2 className="h-5 w-5 text-[#34D399]" />
                </div>
                <span className="font-mono text-xs font-medium text-[#6B7280]">20 MIN</span>
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#111827]">Code Preparation</h2>
              <p className="mt-1.5 text-sm text-[#6B7280]">
                Hands-on DSA & algorithmic coding challenges across 4 languages.
              </p>

              {/* Language Pills with shared layoutId */}
              <div className="mt-5 grid grid-cols-4 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-1">
                {LANGUAGES.map((lang) => {
                  const active = selectedLang === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setSelectedLang(lang.id)}
                      className={`relative rounded-lg py-1.5 font-mono text-xs font-semibold transition ${
                        active ? "text-[#111827]" : "text-[#6B7280] hover:text-[#111827]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="codeLangPill"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-lg bg-white border border-[#E5E7EB] shadow-2xs"
                        />
                      )}
                      <span className="relative z-10">{lang.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => startPractice("coding", null, selectedLang)}
              disabled={startingRound === "coding"}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#111827] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F2937] disabled:opacity-50"
            >
              <ArrowRight className="h-4 w-4 text-[#34D399]" />
              {startingRound === "coding"
                ? "Launching Editor..."
                : `Practice in ${LANGUAGES.find((l) => l.id === selectedLang)?.label}`}
            </button>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
