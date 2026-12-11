import { useState, type FormEvent } from "react";

import { AuthError, AuthField, AuthNote, AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { resetPassword } from "@/lib/auth";
import { PILL } from "@/lib/styles";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // App's PasswordRecoveryDetector looks for this when the email link lands on /
      localStorage.setItem("password_recovery_pending", "true");
      const { error: resetError } = await resetPassword(email);
      if (resetError) {
        localStorage.removeItem("password_recovery_pending");
        setError(resetError.message || "Failed to send reset email. Please try again.");
      } else {
        setSuccess(true);
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const back = { text: "Remember your password?", label: "Sign in", to: "/login" };

  if (success) {
    return (
      <AuthShell title="Check your email" switchTo={back}>
        <AuthNote>
          We've sent a password reset link to <strong>{email}</strong>. Click the link in the email
          to reset your password. The link will expire in 1 hour. If you don't see the email, check
          your spam folder.
        </AuthNote>
        <Button
          variant="secondary"
          className={`${PILL} w-full`}
          onClick={() => {
            setSuccess(false);
            setEmail("");
          }}
        >
          Send another link
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Forgot password?"
      subtitle="No worries! Enter your email address and we'll send you a link to reset your password."
      switchTo={back}
    >
      <AuthError>{error}</AuthError>

      <form onSubmit={submit} className="flex flex-col gap-5">
        <AuthField
          id="email"
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="your@email.com"
          autoFocus
          autoComplete="email"
        />
        <Button type="submit" disabled={loading} className={PILL}>
          {loading ? "Sending..." : "Send reset link"}
        </Button>
      </form>
    </AuthShell>
  );
}
