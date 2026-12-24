import { ArrowLeft, Mail, Shield, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

export default function Profile() {
  const { user } = useAuth();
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

        <div className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-2xs">
          <h1 className="text-2xl font-bold text-[#111827]">Profile</h1>
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-4">
              <User className="h-5 w-5 text-[#2563EB]" />
              <div>
                <p className="text-xs text-[#6B7280]">Full Name</p>
                <p className="font-semibold text-[#111827]">{user?.full_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-4">
              <Mail className="h-5 w-5 text-[#059669]" />
              <div>
                <p className="text-xs text-[#6B7280]">Email</p>
                <p className="font-mono text-sm text-[#111827]">{user?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F7F5] p-4">
              <Shield className="h-5 w-5 text-[#111827]" />
              <div>
                <p className="text-xs text-[#6B7280]">Role & Batch</p>
                <p className="font-mono text-sm uppercase text-[#111827]">
                  {user?.role} {user?.batch_name ? `· ${user.batch_name}` : ""}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
