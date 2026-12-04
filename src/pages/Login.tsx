import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  AUTH_FORM,
  AUTH_GROUP,
  AUTH_INPUT,
  AUTH_LINK,
  AUTH_SUBTITLE,
  AUTH_TITLE,
  AuthFooter,
  AuthShell,
  Divider,
} from "@/components/AuthShell";
import { OAuthButton } from "@/components/OAuthButton";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, ERROR_BOX, FORM_LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const UNCONFIRMED = "Please verify your email address. Check your inbox for the confirmation link.";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  // OAuth reads this after the round trip
  useEffect(() => {
    const redirectTo = new URLSearchParams(location.search).get("redirect") || from;
    if (redirectTo) sessionStorage.setItem("redirectAfterLogin", redirectTo);
  }, [location, from]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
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

      {error && <div className={ERROR_BOX}>{error}</div>}

      <div className="mb-6 flex flex-col gap-3">
        <OAuthButton provider="google">Continue with Google</OAuthButton>
      </div>

      <Divider />

      <form onSubmit={submit} className={AUTH_FORM}>
        <div className={AUTH_GROUP}>
          <label htmlFor="email" className={FORM_LABEL}>
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="your@email.com"
            className={AUTH_INPUT}
          />
        </div>

        <div className={AUTH_GROUP}>
          <label htmlFor="password" className={FORM_LABEL}>
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••"
            className={AUTH_INPUT}
          />
        </div>

        <div className="-mt-2 text-right">
          <Link
            to="/forgot-password"
            className="text-[0.875rem] font-medium text-(--primary-color) no-underline hover:underline"
          >
            Forgot your password?
          </Link>
        </div>

        <button type="submit" className={cn(BTN_PRIMARY, "w-full")}>
          Sign In
        </button>
      </form>

      <AuthFooter>
        Don't have an account?{" "}
        <Link to="/register" className={AUTH_LINK}>
          Sign up
        </Link>
      </AuthFooter>
    </AuthShell>
  );
}
