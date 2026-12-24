import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, GraduationCap, Lock, Mail, User, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BrandWordmark } from "../components/Navbar";

export default function Register() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role") === "teacher" ? "teacher" : "student";

  const [role, setRole] = useState(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [batchName, setBatchName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await register({
        full_name: fullName,
        email,
        password,
        role,
        batch_name: role === "student" && batchName.trim() ? batchName.trim() : null,
      });
      navigate(user.role === "teacher" ? "/teacher" : "/student");
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed. Please check your details.");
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
              Create CodeBuiltz Account
            </h1>
            <p className="mt-1.5 text-sm text-[#6B7280]">
              Start practicing or hosting batch exams in seconds
            </p>
          </div>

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
                      layoutId="registerRolePill"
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
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#9CA3AF]" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Riya Verma"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] py-2.5 pl-10 pr-4 text-sm text-[#111827] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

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
                  placeholder="riya@university.edu"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] py-2.5 pl-10 pr-4 text-sm text-[#111827] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {role === "student" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Batch Name (Optional)
                </label>
                <input
                  type="text"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="CS-2026-A"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] px-4 py-2.5 font-mono text-sm text-[#111827] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#9CA3AF]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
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
              {submitting ? "Creating account..." : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#6B7280]">
            Already have an account?{" "}
            <Link to={`/login?role=${role}`} className="font-semibold text-[#2563EB] hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
