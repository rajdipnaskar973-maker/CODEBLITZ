import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, GraduationCap, Lock, Mail, Sparkles, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BrandWordmark } from "../components/Navbar";

export default function Login() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role") === "teacher" ? "teacher" : "student";
  const redirectTarget = searchParams.get("redirect");

  const [role, setRole] = useState(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const fillDemo = (targetRole) => {
    setRole(targetRole);
    setError("");
    if (targetRole === "student") {
      setEmail("student@codeblitz.dev");
      setPassword("Student@123");
    } else {
      setEmail("teacher@codeblitz.dev");
      setPassword("Teacher@123");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (redirectTarget) {
        navigate(redirectTarget);
      } else {
        navigate(user.role === "teacher" ? "/teacher" : "/student");
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-grid-paper flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <BrandWordmark size="lg" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-sm"
        >
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
              Sign in to CodeBuiltz
            </h1>
            <p className="mt-1.5 text-sm text-[#6B7280]">
              Choose your portal and enter your credentials
            </p>
          </div>

          {/* Role Toggle */}
          <div className="mt-6 grid grid-cols-2 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-1">
            {[
              { id: "student", label: "Student", icon: GraduationCap },
              { id: "teacher", label: "Teacher", icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className={`relative flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                    active ? "text-[#111827]" : "text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="loginRolePill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-lg bg-white shadow-2xs border border-[#E5E7EB]"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#9CA3AF]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] py-2.5 pl-10 pr-4 text-sm text-[#111827] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#9CA3AF]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] py-2.5 pl-10 pr-4 text-sm text-[#111827] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-[#DC2626]/20 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {submitting ? "Signing in..." : `Sign in as ${role === "teacher" ? "Teacher" : "Student"}`}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Demo Quick-Fill */}
          <div className="mt-5 rounded-xl border border-dashed border-[#E5E7EB] bg-[#F7F7F5] p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              <Sparkles className="h-3.5 w-3.5 text-[#059669]" />
              Quick Demo Credentials
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo("student")}
                className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827] transition hover:border-[#2563EB]/40"
              >
                Fill Student
              </button>
              <button
                type="button"
                onClick={() => fillDemo("teacher")}
                className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827] transition hover:border-[#059669]/40"
              >
                Fill Teacher
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-[#6B7280]">
            New to CodeBuiltz?{" "}
            <Link to={`/register?role=${role}`} className="font-semibold text-[#2563EB] hover:underline">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
