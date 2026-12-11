import graduationCap from "@iconify-icons/fluent-emoji-flat/graduation-cap";
import teacher from "@iconify-icons/fluent-emoji-flat/teacher";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { AuthError, AuthShell } from "@/components/AuthShell";
import Emoji from "@/components/Emoji";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { CARD, PILL } from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Role = "student" | "instructor";

const ROLES: { id: Role; icon: typeof teacher; title: string; blurb: string }[] = [
  { id: "student", icon: graduationCap, title: "Student", blurb: "Enroll in courses and learn" },
  { id: "instructor", icon: teacher, title: "Instructor", blurb: "Teach and inspire" },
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
    <AuthShell
      title="I'm here as"
      subtitle="We need to know your role to set up your account properly"
      step={1}
      switchTo={null}
    >
      <AuthError>{error}</AuthError>

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        {ROLES.map((r) => (
          <Button
            key={r.id}
            aria-pressed={role === r.id}
            onClick={() => setRole(r.id)}
            variant="outline"
            className={cn(
              CARD,
              "flex h-auto min-h-40 flex-col items-center gap-2 p-6 text-center whitespace-normal",
              role === r.id && "bg-primary text-primary-foreground",
            )}
          >
            <Emoji icon={r.icon} size={56} />
            <span className="text-xl font-bold">{r.title}</span>
            <span>{r.blurb}</span>
          </Button>
        ))}
      </div>

      <Button onClick={save} disabled={loading} className={`${PILL} w-full`}>
        {loading
          ? "Updating..."
          : `Continue as ${role === "instructor" ? "instructor" : "student"}`}
      </Button>
    </AuthShell>
  );
}
