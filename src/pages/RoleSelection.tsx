import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { AUTH_SUBTITLE, AUTH_TITLE, AuthShell } from "@/components/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, ERROR_BOX } from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Role = "student" | "instructor";

const ROLES: { id: Role; icon: string; title: string; blurb: string }[] = [
  { id: "student", icon: "🎓", title: "Student", blurb: "Enroll in courses and learn" },
  { id: "instructor", icon: "👨‍🏫", title: "Instructor", blurb: "Teach and inspire" },
];

export default function RoleSelection() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [role, setRole] = useState<Role>("student");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!user) return setError("You must be logged in to update your role");
    setLoading(true);
    setError("");
    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ role })
        .eq("id", user.id);
      if (updateError) throw updateError;
      navigate(role === "instructor" ? "/instructor/dashboard" : "/onboarding", { replace: true });
    } catch (err) {
      console.error("Error updating role:", err);
      setError("Failed to update role. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <h2 className={AUTH_TITLE}>Select Your Role</h2>
      <p className={AUTH_SUBTITLE}>We need to know your role to set up your account properly</p>

      {error && <div className={ERROR_BOX}>{error}</div>}

      <div className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4 max-md:grid-cols-1">
        {ROLES.map((r) => (
          <div
            key={r.id}
            onClick={() => setRole(r.id)}
            className={cn(
              "cursor-pointer rounded-xl border-2 border-(--border-color) bg-white p-6 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-(--primary-color) hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)] dark:border-[#374151] dark:bg-[#1f2937] dark:text-[#e5e7eb] dark:hover:border-[#6366f1]",
              role === r.id &&
                "border-(--primary-color) bg-[rgba(99,102,241,0.05)] shadow-[0_0_0_3px_rgba(99,102,241,0.1)] dark:border-[#6366f1] dark:bg-[rgba(99,102,241,0.15)]",
            )}
          >
            <div className="mb-3 text-[2.5rem]">{r.icon}</div>
            <h3 className="mb-1 text-[1.125rem] font-bold text-(--text-primary) max-md:text-[1.1rem]!">
              {r.title}
            </h3>
            <p className="m-0 text-[0.875rem] text-(--text-secondary)">{r.blurb}</p>
          </div>
        ))}
      </div>

      <button onClick={save} disabled={loading} className={cn(BTN_PRIMARY, "w-full")}>
        {loading
          ? "Updating..."
          : `Continue as ${role === "instructor" ? "Instructor" : "Student"}`}
      </button>
    </AuthShell>
  );
}
