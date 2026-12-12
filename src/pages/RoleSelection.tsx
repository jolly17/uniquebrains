import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useSetRole } from "@/apis/profile";
import { AuthError, AuthShell } from "@/components/AuthShell";
import { RolePicker, type Role } from "@/components/RolePicker";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { PILL } from "@/lib/styles";

export default function RoleSelection() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [role, setRole] = useState<Role>("student");
  const setRoleMutation = useSetRole();
  const loading = setRoleMutation.isPending;
  const [signedOut, setSignedOut] = useState(false);
  const error = signedOut
    ? "You must be logged in to update your role"
    : setRoleMutation.isError
      ? "Failed to update role. Please try again."
      : "";

  const save = () => {
    setSignedOut(!user);
    if (!user) return;
    setRoleMutation.mutate(
      { userId: user.id, role },
      {
        onSuccess: () =>
          navigate(role === "instructor" ? "/instructor/dashboard" : "/onboarding", {
            replace: true,
          }),
      },
    );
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

      <Button onClick={save} isLoading={loading} className={`${PILL} w-full`}>
        {loading
          ? "Updating..."
          : `Continue as ${role === "instructor" ? "instructor" : "student"}`}
      </Button>
    </AuthShell>
  );
}
