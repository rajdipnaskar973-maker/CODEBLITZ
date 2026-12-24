import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  BookOpen,
  Info,
  KeyRound,
  LogOut,
  TrendingDown,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ProgressChart from "./ProgressChart";

export default function StudentDrawer({ open, onClose, stats, progress }) {
  const { user, logout } = useAuth();

  const delta = stats?.latest_delta;
  const isPositive = delta !== null && delta !== undefined && delta >= 0;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-[#111827]/25 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-[#E5E7EB] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
              <div>
                <p className="text-sm font-bold text-[#111827]">{user?.full_name}</p>
                <p className="font-mono text-xs text-[#6B7280]">
                  {user?.batch_name ? `Batch ${user.batch_name}` : user?.email}
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#6B7280] transition hover:bg-[#F7F7F5] hover:text-[#111827]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Marks & Total Exams */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                    <Award className="h-3.5 w-3.5 text-[#059669]" />
                    Marks Earned
                  </div>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[#111827]">
                    {stats?.total_marks_earned ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                    <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" />
                    Total Exams
                  </div>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[#111827]">
                    {stats?.total_exams ?? 0}
                  </p>
                </div>
              </div>

              {/* Performance Graph */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    <BarChart3 className="h-3.5 w-3.5" />
                    Performance Graph
                  </span>
                  {delta !== null && delta !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                        isPositive
                          ? "bg-[#059669]/10 text-[#059669]"
                          : "bg-[#DC2626]/10 text-[#DC2626]"
                      }`}
                    >
                      {isPositive ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {isPositive ? `+${delta}%` : `${delta}%`}
                    </span>
                  )}
                </div>
                <ProgressChart points={progress} />
              </div>

              {/* Drawer Navigation */}
              <nav className="space-y-1.5">
                <Link
                  to="/profile"
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#111827] transition hover:bg-[#F7F7F5]"
                >
                  <User className="h-4 w-4 text-[#6B7280]" />
                  Profile
                </Link>
                <Link
                  to="/batch-exam"
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#111827] transition hover:bg-[#F7F7F5]"
                >
                  <KeyRound className="h-4 w-4 text-[#2563EB]" />
                  Batch Exam
                </Link>
                <Link
                  to="/about"
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#111827] transition hover:bg-[#F7F7F5]"
                >
                  <Info className="h-4 w-4 text-[#6B7280]" />
                  About CodeBuiltz
                </Link>
              </nav>
            </div>

            <div className="border-t border-[#E5E7EB] p-4">
              <button
                onClick={() => {
                  onClose();
                  logout();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-4 py-2.5 text-sm font-semibold text-[#DC2626] transition hover:bg-[#DC2626]/5"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
