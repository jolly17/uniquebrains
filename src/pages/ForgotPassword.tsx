import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  AUTH_LINK,
  AUTH_SECONDARY,
  AUTH_SUBMIT,
  AUTH_SUBTITLE,
  AUTH_TITLE,
  AuthError,
  AuthFooter,
  AuthShell,
  AuthStatus,
  STATUS_INSTRUCTIONS,
  TextField,
} from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { resetPassword } from "@/lib/auth";

const schema = z.object({ email: z.email("Enter a valid email address") });
type Values = z.infer<typeof schema>;

const footer = (
  <AuthFooter>
    Remember your password?{" "}
    <Link to="/login" className={AUTH_LINK}>
      Sign in
    </Link>
  </AuthFooter>
);

export default function ForgotPassword() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  const email = useWatch({ control: form.control, name: "email" });

  const submit = async ({ email }: Values) => {
    setError("");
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
    }
  };

  if (success) {
    return (
      <AuthShell logo>
        <AuthStatus
          tone="success"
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
          <Button
            type="button"
            variant="outline"
            className={AUTH_SECONDARY}
            onClick={() => {
              setSuccess(false);
              form.reset({ email: "" });
            }}
          >
            Send Another Link
          </Button>
          {footer}
        </AuthStatus>
      </AuthShell>
    );
  }

  return (
    <AuthShell logo>
      <h2 className={AUTH_TITLE}>Forgot your password?</h2>
      <p className={AUTH_SUBTITLE}>
        No worries! Enter your email address and we'll send you a link to reset your password.
      </p>

      <AuthError>{error}</AuthError>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6" noValidate>
          <TextField
            control={form.control}
            name="email"
            label="Email Address"
            type="email"
            placeholder="your@email.com"
            autoComplete="email"
            autoFocus
          />
          <Button type="submit" disabled={form.formState.isSubmitting} className={AUTH_SUBMIT}>
            {form.formState.isSubmitting ? "Sending..." : "Send Reset Link"}
          </Button>
        </form>
      </Form>

      {footer}
    </AuthShell>
  );
}
