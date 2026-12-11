import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { AuthError, AuthField, AuthShell, Divider } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { OAuthButton } from "@/components/OAuthButton";
import { useAuth } from "@/context/AuthContext";
import { PILL, TEXT_LINK } from "@/lib/styles";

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
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue your learning journey"
      switchTo={{ text: "Don't have an account?", label: "Sign up", to: "/register" }}
    >
      <AuthError>{error}</AuthError>

      <OAuthButton provider="google">Continue with Google</OAuthButton>

      <Divider />

      <form onSubmit={submit} className="flex flex-col gap-5">
        <AuthField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="your@email.com"
          autoComplete="email"
        />
        <AuthField
          id="password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="••••••••"
          autoComplete="current-password"
        />
        <Link to="/forgot-password" className={TEXT_LINK}>
          Forgot your password?
        </Link>
        <Button type="submit" className={PILL}>
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
