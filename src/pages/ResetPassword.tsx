import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { AuthError, AuthField, AuthNote, AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { updatePassword } from "@/lib/auth";
import { PILL } from "@/lib/styles";
import { supabase } from "@/lib/supabase";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) setReady(true);
    });

    let retry: ReturnType<typeof setTimeout>;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) return setReady(true);
      // the code exchange can land a moment after mount, give it one more look
      retry = setTimeout(async () => {
        const { data } = await supabase.auth.getSession();
        if (data.session) setReady(true);
        else setExpired(true);
      }, 2000);
    });

    return () => {
      clearTimeout(retry);
      subscription.unsubscribe();
    };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) return setError("Passwords do not match.");
    if (password.length < 8) return setError("Password must be at least 8 characters long.");

    setLoading(true);
    try {
      const { error: updateError } = await updatePassword(password);
      if (updateError) {
        setError(updateError.message || "Failed to update password. Please try again.");
      } else {
        setSuccess(true);
        setTimeout(() => navigate("/login"), 3000);
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const back = { text: "Remember your password?", label: "Sign in", to: "/login" };

  if (expired) {
    return (
      <AuthShell title="Invalid or expired link" switchTo={back}>
        <AuthNote>
          This password reset link is invalid or has expired. Please request a new one.
        </AuthNote>
        <Button asChild className={`${PILL} w-full`}>
          <Link to="/forgot-password">Request new link</Link>
        </Button>
      </AuthShell>
    );
  }

  if (!ready) {
    return (
      <AuthShell title="Verifying link..." switchTo={back}>
        <AuthNote>Please wait while we verify your password reset link.</AuthNote>
      </AuthShell>
    );
  }

  if (success) {
    return (
      <AuthShell title="Password updated" switchTo={back}>
        <AuthNote>
          Your password has been successfully reset. You'll be redirected to the login page shortly.
        </AuthNote>
        <Button asChild className={`${PILL} w-full`}>
          <Link to="/login">Sign in now</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your new password below. Make sure it's at least 8 characters long."
      switchTo={back}
    >
      <AuthError>{error}</AuthError>

      <form onSubmit={submit} className="flex flex-col gap-5">
        <AuthField
          id="newPassword"
          label="New password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="••••••••"
          minLength={8}
          autoFocus
          autoComplete="new-password"
        />
        <AuthField
          id="confirmPassword"
          label="Confirm new password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          placeholder="••••••••"
          minLength={8}
          autoComplete="new-password"
        />
        <Button type="submit" disabled={loading} className={PILL}>
          {loading ? "Updating..." : "Reset password"}
        </Button>
      </form>
    </AuthShell>
  );
}
