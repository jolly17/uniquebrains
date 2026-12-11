import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { AuthError, AuthField, AuthNote, AuthShell, Divider } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { OAuthButton } from "@/components/OAuthButton";
import { useAuth } from "@/context/AuthContext";
import { PILL, TEXT_LINK } from "@/lib/styles";

export default function Register() {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const { register } = useAuth();

  const change = (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.firstName.trim()) return setError("First name is required");
    if (!form.lastName.trim()) return setError("Last name is required");
    if (form.password !== form.confirmPassword) return setError("Passwords do not match");
    try {
      const result = await register(form);
      if (result.error) setError("Registration failed: " + result.error.message);
      else setSuccess(true);
    } catch {
      setError("Registration failed");
    }
  };

  const field = (name: keyof typeof form, label: string, type = "text", autoComplete?: string) => (
    <AuthField
      id={name}
      label={label}
      type={type}
      value={form[name]}
      onChange={change}
      required
      autoComplete={autoComplete}
    />
  );

  if (success) {
    return (
      <AuthShell title="Check your email" step={0}>
        <AuthNote>
          We've sent a confirmation email to <strong>{form.email}</strong>. Please click the link in
          the email to verify your account. Once verified, you can log in and complete your profile
          setup!
        </AuthNote>
        <Button asChild className={`${PILL} w-full`}>
          <Link to="/login">Go to login</Link>
        </Button>
        <p className="mt-6">
          Didn't receive the email? Check your spam folder or{" "}
          <button type="button" onClick={() => setSuccess(false)} className={TEXT_LINK}>
            try again
          </button>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join UniqueBrains and start your journey"
      step={0}
    >
      <AuthError>{error}</AuthError>

      <OAuthButton provider="google">Continue with Google</OAuthButton>

      <Divider />

      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {field("firstName", "First name", "text", "given-name")}
          {field("lastName", "Last name", "text", "family-name")}
        </div>
        {field("email", "Email", "email", "email")}
        <div className="grid gap-5 sm:grid-cols-2">
          {field("password", "Password", "password", "new-password")}
          {field("confirmPassword", "Confirm password", "password", "new-password")}
        </div>
        <Button type="submit" className={PILL}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
