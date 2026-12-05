import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
  Divider,
  TextField,
} from "@/components/AuthShell";
import { OAuthButton } from "@/components/OAuthButton";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";

const UNCONFIRMED = "Please verify your email address. Check your inbox for the confirmation link.";

const schema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});
type Values = z.infer<typeof schema>;

export default function Login() {
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  // OAuth reads this after the round trip
  useEffect(() => {
    const redirectTo = new URLSearchParams(location.search).get("redirect") || from;
    if (redirectTo) sessionStorage.setItem("redirectAfterLogin", redirectTo);
  }, [location, from]);

  const submit = async ({ email, password }: Values) => {
    setError("");
    try {
      const result = await login(email, password);
      if (result.error) {
        const msg = result.error.message;
        setError(msg?.includes("Email not confirmed") ? UNCONFIRMED : msg || "Invalid credentials");
      } else if (result.profile) {
        const redirectTo = from || sessionStorage.getItem("redirectAfterLogin");
        sessionStorage.removeItem("redirectAfterLogin");
        navigate(redirectTo || "/");
      }
    } catch (err) {
      setError(
        (err as Error).message?.includes("Email not confirmed")
          ? UNCONFIRMED
          : "Invalid credentials",
      );
    }
  };

  return (
    <AuthShell logo>
      <h2 className={AUTH_TITLE}>Welcome Back</h2>
      <p className={AUTH_SUBTITLE}>Sign in to continue your learning journey</p>

      <AuthError>{error}</AuthError>

      <OAuthButton provider="google">Continue with Google</OAuthButton>

      <Divider />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6" noValidate>
          <TextField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            placeholder="your@email.com"
            autoComplete="email"
          />
          <TextField
            control={form.control}
            name="password"
            label="Password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
          />
          <div className="-mt-3 text-right">
            <Link
              to="/forgot-password"
              className="text-[0.9375rem] font-bold text-(--brand-ink) no-underline"
            >
              Forgot your password?
            </Link>
          </div>
          <Button type="submit" disabled={form.formState.isSubmitting} className={AUTH_SUBMIT}>
            Sign In
          </Button>
        </form>
      </Form>

      <AuthFooter>
        Don't have an account?{" "}
        <Link to="/register" className={AUTH_LINK}>
          Sign up
        </Link>
      </AuthFooter>
    </AuthShell>
  );
}
