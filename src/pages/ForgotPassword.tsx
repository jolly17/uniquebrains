import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AuthError, AuthField, AuthNote, AuthShell } from "@/components/AuthShell";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { resetPassword } from "@/lib/auth";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/schema/auth";

export default function ForgotPassword() {
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  const submit = async ({ email }: ForgotPasswordValues) => {
    setError("");
    try {
      // App's PasswordRecoveryDetector looks for this when the email link lands on /
      localStorage.setItem("password_recovery_pending", "true");
      const { error: resetError } = await resetPassword(email);
      if (resetError) {
        localStorage.removeItem("password_recovery_pending");
        setError(resetError.message || "Failed to send reset email. Please try again.");
      } else {
        setSentTo(email);
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    }
  };

  const back = { text: "Remember your password?", label: "Sign in", to: "/login" };

  if (sentTo) {
    return (
      <>
        <SEO title="Forgot password | UniqueBrains" noindex />
        <AuthShell title="Check your email" switchTo={back}>
        <AuthNote>
          We've sent a password reset link to <strong>{sentTo}</strong>. Click the link in the email
          to reset your password. The link will expire in 1 hour. If you don't see the email, check
          your spam folder.
        </AuthNote>
        <Button
          variant="secondary"
          size="pill"
          className="w-full"
          onClick={() => {
            setSentTo("");
            form.reset();
          }}
        >
          Send another link
        </Button>
      </AuthShell>
      </>
    );
  }

  return (
    <>
      <SEO title="Forgot password | UniqueBrains" noindex />
      <AuthShell
        title="Forgot password?"
      subtitle="No worries! Enter your email address and we'll send you a link to reset your password."
      switchTo={back}
    >
      <AuthError>{error}</AuthError>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-5">
          <AuthField
            control={form.control}
            name="email"
            label="Email address"
            type="email"
            required
            placeholder="your@email.com"
            autoFocus
            autoComplete="email"
          />
          <Button type="submit" isLoading={form.formState.isSubmitting} size="pill">
            {form.formState.isSubmitting ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      </Form>
    </AuthShell>
    </>
  );
}
