import { Link } from "react-router-dom";
import { Menu, Terminal, KeyRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function BrandWordmark({ size = "md" }) {
  const textSize = size === "lg" ? "text-2xl" : "text-lg";
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#111827] text-white shadow-xs transition-transform group-hover:scale-[1.03]">
        <Terminal className="h-4.5 w-4.5 text-[#34D399]" />
      </span>
      <span className={`${textSize} font-bold tracking-tight text-[#111827]`}>
        Code<span className="text-[#2563EB]">Builtz</span>
      </span>
    </Link>
  );
}

export default function Navbar({ onOpenDrawer }) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandWordmark />

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/batch-exam"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F7F7F5] px-3 py-1.5 text-xs font-semibold text-[#111827] transition hover:border-[#2563EB]/40 hover:bg-white"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#2563EB]" />
                Batch Exam
              </Link>

              {user.role === "student" && onOpenDrawer ? (
                <button
                  onClick={onOpenDrawer}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-sm font-medium text-[#111827] transition hover:bg-[#F7F7F5]"
                  aria-label="Open student menu"
                >
                  <span className="hidden sm:inline text-xs font-semibold text-[#6B7280]">
                    {user.full_name.split(" ")[0]}
                  </span>
                  <Menu className="h-4 w-4 text-[#111827]" />
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline rounded-md bg-[#F7F7F5] px-2.5 py-1 font-mono text-xs font-medium text-[#374151] border border-[#E5E7EB]">
                    {user.role.toUpperCase()}
                  </span>
                  <button
                    onClick={logout}
                    className="rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#374151] transition hover:bg-[#F7F7F5]"
                  >
                    Logout
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login?role=student"
                className="rounded-lg px-3.5 py-1.5 text-sm font-semibold text-[#374151] transition hover:bg-[#F7F7F5]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
