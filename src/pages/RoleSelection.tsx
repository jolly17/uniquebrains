import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { AuthError, AuthShell } from "@/components/AuthShell";
import { RolePicker, type Role } from "@/components/RolePicker";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { PILL } from "@/lib/styles";
import { supabase } from "@/lib/supabase";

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

      <div className="mb-8">
        <RolePicker value={role} onChange={setRole} />
      </div>

      <Button onClick={save} disabled={loading} className={`${PILL} w-full`}>
        {loading
          ? "Updating..."
          : `Continue as ${role === "instructor" ? "instructor" : "student"}`}
      </Button>
    </AuthShell>
  );
}
