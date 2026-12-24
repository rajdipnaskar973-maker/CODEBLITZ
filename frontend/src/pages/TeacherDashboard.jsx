import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Copy,
  FilePlus2,
  Share2,
  Trophy,
} from "lucide-react";
import api from "../api/client";
import Navbar from "../components/Navbar";

export default function TeacherDashboard() {
  const [tab, setTab] = useState("exams");
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [results, setResults] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Question form state
  const [qForm, setQForm] = useState({
    topic_id: "",
    round_type: "aptitude",
    language: "python",
    difficulty: "medium",
    prompt: "",
    options_text: "Option A\nOption B\nOption C\nOption D",
    correct_answer: "",
    starter_code: "",
    explanation: "",
    marks: 1,
  });

  // Exam form state
  const [examTitle, setExamTitle] = useState("");
  const [examDesc, setExamDesc] = useState("");
  const [duration, setDuration] = useState(30);
  const [maxSwitches, setMaxSwitches] = useState(3);
  const [selectedQIds, setSelectedQIds] = useState([]);

  const loadData = async () => {
    try {
      const [tRes, qRes, eRes] = await Promise.all([
        api.get("/api/topics"),
        api.get("/api/questions"),
        api.get("/api/teacher/exams"),
      ]);
      setTopics(tRes.data);
      setQuestions(qRes.data);
      setExams(eRes.data);
      if (tRes.data.length && !qForm.topic_id) {
        setQForm((prev) => ({ ...prev, topic_id: String(tRes.data[0].id) }));
      }
    } catch {
      // handled by auth interceptor
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const isCoding = qForm.round_type === "coding";
      const options = isCoding
        ? null
        : qForm.options_text
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);

      await api.post("/api/teacher/questions", {
        topic_id: Number(qForm.topic_id),
        round_type: qForm.round_type,
        language: isCoding ? qForm.language : null,
        difficulty: qForm.difficulty,
        prompt: qForm.prompt,
        options_json: options,
        correct_answer: qForm.correct_answer,
        starter_code: isCoding ? qForm.starter_code : null,
        explanation: qForm.explanation || null,
        marks: Number(qForm.marks),
      });
      setMessage("Question added to your bank.");
      setQForm((prev) => ({ ...prev, prompt: "", correct_answer: "", explanation: "" }));
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not create question.");
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const now = new Date();
      const ends = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      await api.post("/api/teacher/exams", {
        title: examTitle,
        description: examDesc || null,
        duration_minutes: Number(duration),
        starts_at: now.toISOString(),
        ends_at: ends.toISOString(),
        max_tab_switches: Number(maxSwitches),
        questions: selectedQIds.map((qid, idx) => ({
          question_id: qid,
          order_index: idx,
          marks: questions.find((q) => q.id === qid)?.marks || 1,
        })),
      });
      setMessage("Batch Exam scheduled! Copy the WhatsApp invite below.");
      setExamTitle("");
      setExamDesc("");
      setSelectedQIds([]);
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not create batch exam.");
    }
  };

  const viewResults = async (examId) => {
    setSelectedExamId(examId);
    setTab("results");
    try {
      const res = await api.get(`/api/teacher/exams/${examId}/results`);
      setResults(res.data);
    } catch {
      setResults([]);
    }
  };

  const copyWhatsAppInvite = (exam) => {
    const url = `${window.location.origin}/batch-exam?code=${exam.join_code}`;
    const text = `CodeBuiltz Batch Exam: *${exam.title}*\nJoin Code: *${exam.join_code}*\nDuration: ${exam.duration_minutes} mins | Max Tab Switches: ${exam.max_tab_switches}\nOpen Link: ${url}`;
    navigator.clipboard.writeText(text);
    setCopiedId(exam.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleQuestionSelection = (id) => {
    setSelectedQIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#059669]">
              CodeBuiltz Teacher Studio
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#111827]">
              Batch Exams & Question Bank
            </h1>
          </div>

          <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-white p-1">
            {[
              { id: "exams", label: "Batch Exams", icon: CalendarPlus },
              { id: "questions", label: "Add Question", icon: FilePlus2 },
              { id: "results", label: "Leaderboard", icon: Trophy },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`relative flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    active ? "text-[#111827]" : "text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="teacherTabPill"
                      className="absolute inset-0 rounded-lg bg-[#F7F7F5] border border-[#E5E7EB]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {message && (
          <div className="mt-5 rounded-xl border border-[#059669]/25 bg-[#059669]/10 px-4 py-3 text-sm font-medium text-[#059669]">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/10 px-4 py-3 text-sm font-medium text-[#DC2626]">
            {error}
          </div>
        )}

        {/* TAB 1: BATCH EXAMS */}
        {tab === "exams" && (
          <div className="mt-8 grid gap-6 lg:grid-cols-5">
            <form
              onSubmit={handleCreateExam}
              className="lg:col-span-2 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4"
            >
              <h2 className="text-lg font-bold text-[#111827]">Schedule Batch Exam</h2>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Exam Title</label>
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="CS-2026 Placement Mock #1"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3.5 py-2 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Duration (min)</label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3.5 py-2 font-mono text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Max Tab Switches</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={maxSwitches}
                    onChange={(e) => setMaxSwitches(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3.5 py-2 font-mono text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6B7280]">
                  Select Questions ({selectedQIds.length} chosen)
                </label>
                <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-2.5">
                  {questions.map((q) => (
                    <label
                      key={q.id}
                      className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-white p-2 text-xs border border-[#E5E7EB]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedQIds.includes(q.id)}
                        onChange={() => toggleQuestionSelection(q.id)}
                        className="mt-0.5 accent-[#2563EB]"
                      />
                      <span className="line-clamp-2 text-[#111827]">
                        <span className="font-mono font-semibold text-[#2563EB]">
                          [{q.round_type.toUpperCase()}]
                        </span>{" "}
                        {q.prompt}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#111827] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F2937]"
              >
                Create & Generate Invite Code
              </button>
            </form>

            {/* Scheduled Exams List */}
            <div className="lg:col-span-3 space-y-4">
              {exams.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#6B7280]">
                  No batch exams scheduled yet. Create one on the left to generate a WhatsApp invite link.
                </div>
              ) : (
                exams.map((exam) => (
                  <div
                    key={exam.id}
                    className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="inline-block rounded-md bg-[#2563EB]/10 px-2.5 py-1 font-mono text-xs font-bold text-[#2563EB]">
                          {exam.join_code}
                        </span>
                        <h3 className="mt-2 text-lg font-bold text-[#111827]">{exam.title}</h3>
                        <p className="mt-1 font-mono text-xs text-[#6B7280]">
                          {exam.duration_minutes} mins · Max {exam.max_tab_switches} tab switches
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => copyWhatsAppInvite(exam)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3 py-2 text-xs font-semibold text-[#111827] transition hover:bg-white"
                        >
                          {copiedId === exam.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#059669]" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3.5 w-3.5 text-[#059669]" />
                              Copy WhatsApp Invite
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => viewResults(exam.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                        >
                          <Trophy className="h-3.5 w-3.5" />
                          Results
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: CREATE QUESTION */}
        {tab === "questions" && (
          <form
            onSubmit={handleCreateQuestion}
            className="mt-8 max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4"
          >
            <h2 className="text-lg font-bold text-[#111827]">Create Custom Question</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Track</label>
                <select
                  value={qForm.round_type}
                  onChange={(e) => setQForm({ ...qForm, round_type: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3 py-2 text-sm"
                >
                  <option value="aptitude">Aptitude</option>
                  <option value="technical">Technical</option>
                  <option value="coding">Coding</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Topic</label>
                <select
                  value={qForm.topic_id}
                  onChange={(e) => setQForm({ ...qForm, topic_id: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3 py-2 text-sm"
                >
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.round_type})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Marks</label>
                <input
                  type="number"
                  min={1}
                  value={qForm.marks}
                  onChange={(e) => setQForm({ ...qForm, marks: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            {qForm.round_type === "coding" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Language</label>
                <select
                  value={qForm.language}
                  onChange={(e) => setQForm({ ...qForm, language: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3 py-2 font-mono text-sm"
                >
                  <option value="c">C</option>
                  <option value="cpp">C++</option>
                  <option value="java">Java</option>
                  <option value="python">Python</option>
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Question Prompt</label>
              <textarea
                required
                rows={3}
                value={qForm.prompt}
                onChange={(e) => setQForm({ ...qForm, prompt: e.target.value })}
                placeholder="Enter the problem statement..."
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-3 text-sm"
              />
            </div>

            {qForm.round_type !== "coding" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6B7280]">
                  MCQ Options (one per line)
                </label>
                <textarea
                  rows={4}
                  value={qForm.options_text}
                  onChange={(e) => setQForm({ ...qForm, options_text: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-3 font-mono text-xs"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#6B7280]">
                Correct Answer (exact option text or reference solution)
              </label>
              <input
                type="text"
                required
                value={qForm.correct_answer}
                onChange={(e) => setQForm({ ...qForm, correct_answer: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              Save Question
            </button>
          </form>
        )}

        {/* TAB 3: LEADERBOARD */}
        {tab === "results" && (
          <div className="mt-8 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#111827]">Student Leaderboard & Proctoring Flags</h2>
              <select
                value={selectedExamId || ""}
                onChange={(e) => viewResults(Number(e.target.value))}
                className="rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-3 py-1.5 text-xs font-semibold"
              >
                <option value="" disabled>
                  Select an exam...
                </option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.join_code} — {ex.title}
                  </option>
                ))}
              </select>
            </div>

            {results.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#6B7280]">
                No student submissions recorded for this exam yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-xs uppercase text-[#6B7280]">
                      <th className="py-3 pr-4">Student</th>
                      <th className="py-3 pr-4">Batch</th>
                      <th className="py-3 pr-4">Score</th>
                      <th className="py-3 pr-4">Tab Switches</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {results.map((r) => (
                      <tr key={r.attempt_id}>
                        <td className="py-3 pr-4 font-semibold text-[#111827]">
                          {r.student_name}
                          <div className="text-xs font-normal text-[#6B7280]">{r.student_email}</div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">{r.batch_name || "—"}</td>
                        <td className="py-3 pr-4 font-mono font-semibold text-[#059669]">
                          {r.total_score}/{r.max_score} ({r.percentage}%)
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                              r.tab_switch_count > 0
                                ? "bg-[#DC2626]/10 text-[#DC2626]"
                                : "bg-[#059669]/10 text-[#059669]"
                            }`}
                          >
                            {r.tab_switch_count > 0 && <AlertTriangle className="h-3 w-3" />}
                            {r.tab_switch_count}
                          </span>
                        </td>
                        <td className="py-3 font-mono text-xs uppercase">{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
