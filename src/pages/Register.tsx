import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";

import {
  AUTH_FORM,
  AUTH_GROUP,
  AUTH_INPUT,
  AUTH_LINK,
  AUTH_SUBTITLE,
  AUTH_TEXT_INPUT,
  AUTH_TITLE,
  AuthFooter,
  AuthShell,
  AuthStatus,
  Divider,
  STATUS_INSTRUCTIONS,
} from "@/components/AuthShell";
import { OAuthButton } from "@/components/OAuthButton";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, ERROR_BOX, FORM_LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const FIELDS = [
  { name: "email", label: "Email", type: "email" },
  { name: "password", label: "Password", type: "password" },
  { name: "confirmPassword", label: "Confirm Password", type: "password" },
] as const;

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

  const field = (name: keyof typeof form, label: string, type = "text") => (
    <div key={name} className={AUTH_GROUP}>
      <label htmlFor={name} className={FORM_LABEL}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={form[name]}
        onChange={change}
        required
        className={cn(AUTH_INPUT, type === "text" && AUTH_TEXT_INPUT)}
      />
    </div>
  );

  if (success) {
    return (
      <AuthShell>
        <AuthStatus
          icon="✅"
          title="Check Your Email!"
          message={
            <>
              We've sent a confirmation email to <strong>{form.email}</strong>
            </>
          }
        >
          <p className={STATUS_INSTRUCTIONS}>
            Please click the link in the email to verify your account. Once verified, you can log in
            and complete your profile setup!
          </p>
          <div className="mb-6">
            <Link to="/login" className={BTN_PRIMARY}>
              Go to Login
            </Link>
          </div>
          <p className="text-[0.875rem] text-(--text-secondary)">
            Didn't receive the email? Check your spam folder or{" "}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setSuccess(false);
              }}
              className="cursor-pointer text-(--primary-color) underline"
            >
              try again
            </a>
          </p>
        </AuthStatus>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h2 className={AUTH_TITLE}>Create Your Account</h2>
      <p className={AUTH_SUBTITLE}>Join UniqueBrains and start your journey</p>

      {error && <div className={ERROR_BOX}>{error}</div>}

      <div className="mb-6 flex flex-col gap-3">
        <OAuthButton provider="google">Continue with Google</OAuthButton>
      </div>

      <Divider />

      <form onSubmit={submit} className={AUTH_FORM}>
        <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
          {field("firstName", "First Name")}
          {field("lastName", "Last Name")}
        </div>
        {FIELDS.map((f) => field(f.name, f.label, f.type))}
        <button type="submit" className={cn(BTN_PRIMARY, "w-full")}>
          Create Account
        </button>
      </form>

      <AuthFooter>
        Already have an account?{" "}
        <Link to="/login" className={AUTH_LINK}>
          Sign in
        </Link>
      </AuthFooter>
    </AuthShell>
  );
}
