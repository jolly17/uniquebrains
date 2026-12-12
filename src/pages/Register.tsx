import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { AuthError, AuthField, AuthNote, AuthShell, Divider } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { OAuthButton } from "@/components/OAuthButton";
import { RolePicker, type Role } from "@/components/RolePicker";
import { useAuth } from "@/context/AuthContext";
import { PILL } from "@/lib/styles";

export default function Register() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: (params.get("role") === "instructor" ? "instructor" : "student") as Role,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [step, setStep] = useState(0);
  const { register } = useAuth();

  const change = (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.firstName.trim()) return setError("First name is required");
    if (!form.lastName.trim()) return setError("Last name is required");
    if (form.password !== form.confirmPassword) return setError("Passwords do not match");
    if (step === 0) return setStep(1);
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
      <AuthShell title="Check your email" step={2}>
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
          <Button type="button" variant="link" onClick={() => setSuccess(false)}>
            try again
          </Button>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={step === 0 ? "Create your account" : "I'm here as"}
      subtitle={
        step === 0
          ? "Join UniqueBrains and start your journey"
          : "We need to know your role to set up your account properly"
      }
      step={step}
    >
      <AuthError>{error}</AuthError>

      {step === 0 && (
        <>
          <OAuthButton provider="google">Continue with Google</OAuthButton>
          <Divider />
        </>
      )}

      <form onSubmit={submit} className="flex flex-col gap-5">
        {step === 1 && (
          <RolePicker value={form.role} onChange={(role) => setForm({ ...form, role })} />
        )}
        <div className={step === 0 ? "contents" : "hidden"}>
          <div className="grid gap-5 sm:grid-cols-2">
            {field("firstName", "First name", "text", "given-name")}
            {field("lastName", "Last name", "text", "family-name")}
          </div>
          {field("email", "Email", "email", "email")}
          <div className="grid gap-5 sm:grid-cols-2">
            {field("password", "Password", "password", "new-password")}
            {field("confirmPassword", "Confirm password", "password", "new-password")}
          </div>
        </div>
        <div className="flex items-center gap-6">
          {step === 1 && (
            <Button type="button" variant="link" onClick={() => setStep(0)}>
              Back
            </Button>
          )}
          <Button type="submit" className={PILL}>
            {step === 0 ? "Next" : `Continue as ${form.role}`}
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}
