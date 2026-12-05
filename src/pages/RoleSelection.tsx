import { useState } from "react";
import { ChalkboardTeacher, GraduationCap } from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";

import { AUTH_SUBTITLE, AUTH_TITLE, AuthError, AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { BTN_LIP, PRESS } from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Role = "student" | "instructor";

const ROLES: { id: Role; title: string; blurb: string; Icon: typeof GraduationCap }[] = [
  { id: "student", title: "Student", blurb: "Enroll in courses and learn", Icon: GraduationCap },
  {
    id: "instructor",
    title: "Instructor",
    blurb: "Teach and inspire",
    Icon: ChalkboardTeacher,
  },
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

      <AuthError>{error}</AuthError>

      <div className="mb-6 grid grid-cols-2 gap-3 pb-1">
        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={role === r.id}
            onClick={() => setRole(r.id)}
            className={cn(PRESS, "flex h-full flex-col items-center gap-2 p-5 text-center")}
          >
            <r.Icon weight="duotone" size={40} className="text-(--sec)" />
            <span className="text-lg font-extrabold">{r.title}</span>
            <span className="text-[0.9375rem] font-normal text-(--muted-ink)">{r.blurb}</span>
          </button>
        ))}
      </div>

      <Button onClick={save} disabled={loading} className={`${BTN_LIP.default} w-full`}>
        {loading
          ? "Updating..."
          : `Continue as ${role === "instructor" ? "Instructor" : "Student"}`}
      </Button>
    </AuthShell>
  );
}
