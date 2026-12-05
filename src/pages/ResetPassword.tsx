import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  AUTH_LINK,
  AUTH_SUBMIT,
  AUTH_SUBTITLE,
  AUTH_TITLE,
  AuthError,
  AuthFooter,
  AuthShell,
  AuthStatus,
  TextField,
} from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { updatePassword } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const schema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters long."),
    confirm: z.string().min(1, "Please confirm your password."),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Passwords do not match.",
  });
type Values = z.infer<typeof schema>;

const footer = (
  <AuthFooter>
    Remember your password?{" "}
    <Link to="/login" className={AUTH_LINK}>
      Sign in
    </Link>
  </AuthFooter>
);

export default function ResetPassword() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);
  const navigate = useNavigate();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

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

  const submit = async ({ password }: Values) => {
    setError("");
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
    }
  };

  if (expired) {
    return (
      <AuthShell logo>
        <AuthStatus
          tone="error"
          title="Invalid or Expired Link"
          message="This password reset link is invalid or has expired. Please request a new one."
        >
          <Button asChild className={`${AUTH_SUBMIT} mb-6`}>
            <Link to="/forgot-password">Request New Link</Link>
          </Button>
          {footer}
        </AuthStatus>
      </AuthShell>
    );
  }

  if (!ready) {
    return (
      <AuthShell logo>
        <AuthStatus
          tone="wait"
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
          tone="success"
          title="Password Updated!"
          message="Your password has been successfully reset. You'll be redirected to the login page shortly."
        >
          <Button asChild className={`${AUTH_SUBMIT} mb-6`}>
            <Link to="/login">Sign In Now</Link>
          </Button>
        </AuthStatus>
      </AuthShell>
    );
  }

  return (
    <AuthShell logo>
      <h2 className={AUTH_TITLE}>Reset Your Password</h2>
      <p className={AUTH_SUBTITLE}>
        Enter your new password below. Make sure it's at least 8 characters long.
      </p>

      <AuthError>{error}</AuthError>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6" noValidate>
          <TextField
            control={form.control}
            name="password"
            label="New Password"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
            autoFocus
          />
          <TextField
            control={form.control}
            name="confirm"
            label="Confirm New Password"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
          />
          <Button type="submit" disabled={form.formState.isSubmitting} className={AUTH_SUBMIT}>
            {form.formState.isSubmitting ? "Updating..." : "Reset Password"}
          </Button>
        </form>
      </Form>

      {footer}
    </AuthShell>
  );
}
