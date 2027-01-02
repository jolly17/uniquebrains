import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";

import { AuthError, AuthField, AuthShell, Divider } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { OAuthButton } from "@/components/OAuthButton";
import { ResendEmail } from "@/components/ResendEmail";
import SEO from "@/components/SEO";
import { useAuth } from "@/context/AuthContext";
import { useNext } from "@/hooks/useNext";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { loginSchema, type LoginValues } from "@/schema/auth";

const UNCONFIRMED = "Please verify your email address. Check your inbox for the confirmation link.";

export default function Login() {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const [error, setError] = useState("");
  const [unconfirmed, setUnconfirmed] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const { next, withNext } = useNext();

  const submit = async ({ email, password }: LoginValues) => {
    setError("");
    setUnconfirmed("");
    const fail = (message?: string) => {
      const waiting = !!message?.includes("Email not confirmed");
      if (waiting) setUnconfirmed(email);
      setError(waiting ? UNCONFIRMED : message || "Invalid credentials");
    };
    try {
      const result = await login(email, password);
      if (result.error) {
        fail(result.error.message);
      } else if (result.profile) {
        navigate(next || "/");
      }
    } catch (err) {
      fail((err as Error).message);
    }
  };

  return (
    <>
      <SEO title="Sign in | UniqueBrains" noindex />
      <AuthShell
        title="Welcome back"
      subtitle="Sign in to continue your learning journey"
      switchTo={{ text: "Don't have an account?", label: "Sign up", to: withNext("/register") }}
    >
      <AuthError>{error}</AuthError>
      {unconfirmed && (
        <div className="mb-5">
          <ResendEmail key={unconfirmed} email={unconfirmed} next={next} />
        </div>
      )}

      <OAuthButton provider="google" next={next}>
        Continue with Google
      </OAuthButton>

      <Divider />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-5">
          <AuthField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            required
            placeholder="your@email.com"
            autoComplete="email"
          />
          <AuthField
            control={form.control}
            name="password"
            label="Password"
            type="password"
            required
            placeholder="••••••••"
            autoComplete="current-password"
          />
          <Link to="/forgot-password" className={`${TEXT_LINK} ${TAP}`}>
            Forgot your password?
          </Link>
          <Button type="submit" isLoading={form.formState.isSubmitting} size="pill">
            Sign in
          </Button>
        </form>
      </Form>
    </AuthShell>
    </>
  );
}
