import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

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
  STATUS_INSTRUCTIONS,
} from "@/components/AuthShell";
import { resetPassword } from "@/lib/auth";
import { BTN_PRIMARY, BTN_SECONDARY, ERROR_BOX, FORM_LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const footer = (
  <AuthFooter>
    Remember your password?{" "}
    <Link to="/login" className={AUTH_LINK}>
      Sign in
    </Link>
  </AuthFooter>
);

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

  if (success) {
    return (
      <AuthShell logo>
        <AuthStatus
          icon="📧"
          title="Check Your Email"
          message={
            <>
              We've sent a password reset link to <strong>{email}</strong>
            </>
          }
        >
          <p className={STATUS_INSTRUCTIONS}>
            Click the link in the email to reset your password. The link will expire in 1 hour. If
            you don't see the email, check your spam folder.
          </p>
          <div className="mb-6">
            <button
              onClick={() => {
                setSuccess(false);
                setEmail("");
              }}
              className={cn(BTN_SECONDARY, "w-full")}
            >
              Send Another Link
            </button>
          </div>
          {footer}
        </AuthStatus>
      </AuthShell>
    );
  }

  return (
    <AuthShell logo>
      <h2 className={AUTH_TITLE}>Forgot Password?</h2>
      <p className={AUTH_SUBTITLE}>
        No worries! Enter your email address and we'll send you a link to reset your password.
      </p>

      {error && <div className={ERROR_BOX}>{error}</div>}

      <form onSubmit={submit} className={AUTH_FORM}>
        <div className={AUTH_GROUP}>
          <label htmlFor="email" className={FORM_LABEL}>
            Email Address
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="your@email.com"
            autoFocus
            className={AUTH_INPUT}
          />
        </div>
        <button type="submit" disabled={loading} className={cn(BTN_PRIMARY, "w-full")}>
          {loading ? "Sending..." : "Send Reset Link"}
        </button>
      </form>

      {footer}
    </AuthShell>
  );
}
