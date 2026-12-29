import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";

import { AuthError, AuthField, AuthNote, AuthShell, Divider } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { OAuthButton } from "@/components/OAuthButton";
import { ResendEmail } from "@/components/ResendEmail";
import SEO from "@/components/SEO";
import { useAuth } from "@/context/AuthContext";
import { useNext } from "@/hooks/useNext";
import { registerSchema, type RegisterValues } from "@/schema/auth";
import { trackEvent } from "@/utils/analytics";

export default function Register() {
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });
  const email = useWatch({ control: form.control, name: "email" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const { register } = useAuth();
  const { next, withNext } = useNext();
  const signIn = { text: "Already have an account?", label: "Sign in", to: withNext("/login") };

  const submit = async (values: RegisterValues) => {
    setError("");
    trackEvent("sign_up_start", { method: "email" });
    try {
      const result = await register({ ...values, next });
      if (result.error) setError("Registration failed: " + result.error.message);
      else setSuccess(true);
    } catch {
      setError("Registration failed");
    }
  };

  const field = (
    name: keyof RegisterValues,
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
      <>
        <SEO title="Join free | UniqueBrains" noindex />
        <AuthShell title="Check your email" step={1} switchTo={signIn}>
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
          onClick={() => setSuccess(false)}
        >
          Wrong email? Change it
        </Button>
      </AuthShell>
      </>
    );
  }

  return (
    <>
      <SEO title="Join free | UniqueBrains" noindex />
      <AuthShell
        title="Create your account"
      subtitle="Join UniqueBrains and start your journey"
      step={0}
      switchTo={signIn}
    >
      <AuthError>{error}</AuthError>

      <OAuthButton provider="google" next={next}>
        Continue with Google
      </OAuthButton>
      <Divider />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(submit, () => setError(""))}
          className="flex flex-col gap-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            {field("firstName", "First name", "text", "given-name")}
            {field("lastName", "Last name", "text", "family-name")}
          </div>
          {field("email", "Email", "email", "email")}
          <div className="grid gap-5 sm:grid-cols-2">
            {field("password", "Password", "password", "new-password")}
            {field("confirmPassword", "Confirm password", "password", "new-password")}
          </div>
          <Button type="submit" isLoading={form.formState.isSubmitting} size="pill">
            Create account
          </Button>
        </form>
      </Form>
    </AuthShell>
    </>
  );
}
