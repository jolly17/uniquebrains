import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";

import { AuthError, AuthField, AuthNote, AuthShell, Divider } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";
import { OAuthButton } from "@/components/OAuthButton";
import { ResendEmail } from "@/components/ResendEmail";
import { RolePicker } from "@/components/RolePicker";
import { useAuth } from "@/context/AuthContext";
import { useNext } from "@/hooks/useNext";
import { registerSchema, type RegisterValues } from "@/schema/auth";
import { trackEvent } from "@/utils/analytics";

export default function Register() {
  const [params] = useSearchParams();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: params.get("role") === "instructor" ? "instructor" : "student",
    },
  });
  const [email, role] = useWatch({ control: form.control, name: ["email", "role"] });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [step, setStep] = useState(0);
  const { register } = useAuth();
  const { next, withNext } = useNext();
  const signIn = { text: "Already have an account?", label: "Sign in", to: withNext("/login") };

  const submit = async (values: RegisterValues) => {
    setError("");
    if (step === 0) {
      trackEvent("sign_up_start", { method: "email" });
      return setStep(1);
    }
    try {
      const result = await register({ ...values, next });
      if (result.error) setError("Registration failed: " + result.error.message);
      else setSuccess(true);
    } catch {
      setError("Registration failed");
    }
  };

  const field = (
    name: Exclude<keyof RegisterValues, "role">,
    label: string,
    type = "text",
    autoComplete?: string,
  ) => (
    <AuthField
      control={form.control}
      name={name}
      label={label}
      type={type}
      required
      autoComplete={autoComplete}
    />
  );

  if (success) {
    return (
      <AuthShell title="Check your email" step={2} switchTo={signIn}>
        <AuthNote>
          We've sent a confirmation email to <strong>{email}</strong>. Please click the link in the
          email to verify your account. Once verified, you can log in and complete your profile
          setup!
        </AuthNote>
        <Button asChild size="pill" className="w-full">
          <Link to={signIn.to}>Go to login</Link>
        </Button>
        <p className="mt-6 mb-3">Didn't receive the email? Check your spam folder.</p>
        <ResendEmail email={email} next={next} justSent />
        <Button
          type="button"
          variant="text"
          className="mt-4"
          onClick={() => {
            setSuccess(false);
            setStep(0);
          }}
        >
          Wrong email? Change it
        </Button>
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
      switchTo={signIn}
    >
      <AuthError>{error}</AuthError>

      {step === 0 && (
        <>
          <OAuthButton provider="google" next={next} role={role}>
            Continue with Google
          </OAuthButton>
          <Divider />
        </>
      )}

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(submit, () => setError(""))}
          className="flex flex-col gap-5"
        >
          {step === 1 && (
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => <RolePicker value={field.value} onChange={field.onChange} />}
            />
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
            <Button type="submit" isLoading={form.formState.isSubmitting} size="pill">
              {step === 0 ? "Next" : `Continue as ${role}`}
            </Button>
          </div>
        </form>
      </Form>
    </AuthShell>
  );
}
