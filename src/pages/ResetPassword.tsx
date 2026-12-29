import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";

import { AuthError, AuthField, AuthNote, AuthShell } from "@/components/AuthShell";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { updatePassword } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { newPasswordSchema, type NewPasswordValues } from "@/schema/auth";

function ResetPassword() {
  const form = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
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

  const submit = async ({ newPassword }: NewPasswordValues) => {
    setError("");
    try {
      const { error: updateError } = await updatePassword(newPassword);
      if (updateError) {
        setError(updateError.message || "Failed to update password. Please try again.");
      } else {
        setSuccess(true);
        setTimeout(() => navigate("/login"), 3000);
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    }
  };

  const back = { text: "Remember your password?", label: "Sign in", to: "/login" };

  if (expired) {
    return (
      <AuthShell title="Invalid or expired link" switchTo={back}>
        <AuthNote>
          This password reset link is invalid or has expired. Please request a new one.
        </AuthNote>
        <Button asChild size="pill" className="w-full">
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
        <Button asChild size="pill" className="w-full">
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

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(submit, () => setError(""))}
          className="flex flex-col gap-5"
        >
          <AuthField
            control={form.control}
            name="newPassword"
            label="New password"
            type="password"
            required
            placeholder="••••••••"
            minLength={8}
            autoFocus
            autoComplete="new-password"
          />
          <AuthField
            control={form.control}
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            required
            placeholder="••••••••"
            minLength={8}
            autoComplete="new-password"
          />
          <Button type="submit" isLoading={form.formState.isSubmitting} size="pill">
            {form.formState.isSubmitting ? "Updating..." : "Reset password"}
          </Button>
        </form>
      </Form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <>
      <SEO title="Reset password | UniqueBrains" noindex />
      <ResetPassword />
    </>
  );
}
