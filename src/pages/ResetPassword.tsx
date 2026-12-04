import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  AUTH_FORM,
  AUTH_GROUP,
  AUTH_INPUT,
  AUTH_LINK,
  AUTH_SUBTITLE,
  AUTH_TITLE,
  AuthFooter,
  AuthShell,
  AuthStatus,
} from "@/components/AuthShell";
import { updatePassword } from "@/lib/auth";
import { BTN_PRIMARY, ERROR_BOX, FORM_LABEL } from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const FULL_LINK = cn(BTN_PRIMARY, "block w-full p-3.5 text-center no-underline max-md:py-3");

const footer = (
  <AuthFooter>
    Remember your password?{" "}
    <Link to="/login" className={AUTH_LINK}>
      Sign in
    </Link>
  </AuthFooter>
);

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

  if (expired) {
    return (
      <AuthShell logo>
        <AuthStatus
          icon="⚠️"
          title="Invalid or Expired Link"
          message="This password reset link is invalid or has expired. Please request a new one."
        >
          <div className="mb-6">
            <Link to="/forgot-password" className={FULL_LINK}>
              Request New Link
            </Link>
          </div>
          {footer}
        </AuthStatus>
      </AuthShell>
    );
  }

  if (!ready) {
    return (
      <AuthShell logo>
        <AuthStatus
          icon="⏳"
          title="Verifying Link..."
          message="Please wait while we verify your password reset link."
        />
      </AuthShell>
    );
  }

  if (success) {
    return (
      <AuthShell logo>
        <AuthStatus
          icon="✅"
          title="Password Updated!"
          message="Your password has been successfully reset. You'll be redirected to the login page shortly."
        >
          <div className="mb-6">
            <Link to="/login" className={FULL_LINK}>
              Sign In Now
            </Link>
          </div>
        </AuthStatus>
      </AuthShell>
    );
  }

  const input = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
    autoFocus = false,
  ) => (
    <div className={AUTH_GROUP}>
      <label htmlFor={id} className={FORM_LABEL}>
        {label}
      </label>
      <input
        id={id}
        type="password"
        value={value}
        onChange={(e) => set(e.target.value)}
        required
        placeholder="••••••••"
        minLength={8}
        autoFocus={autoFocus}
        className={AUTH_INPUT}
      />
    </div>
  );

  return (
    <AuthShell logo>
      <h2 className={AUTH_TITLE}>Reset Your Password</h2>
      <p className={AUTH_SUBTITLE}>
        Enter your new password below. Make sure it's at least 8 characters long.
      </p>

      {error && <div className={ERROR_BOX}>{error}</div>}

      <form onSubmit={submit} className={AUTH_FORM}>
        {input("newPassword", "New Password", password, setPassword, true)}
        {input("confirmPassword", "Confirm New Password", confirm, setConfirm)}
        <button type="submit" disabled={loading} className={cn(BTN_PRIMARY, "w-full")}>
          {loading ? "Updating..." : "Reset Password"}
        </button>
      </form>

      {footer}
    </AuthShell>
  );
}
