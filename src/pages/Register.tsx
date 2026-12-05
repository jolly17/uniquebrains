import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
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
  Divider,
  STATUS_INSTRUCTIONS,
  TextField,
} from "@/components/AuthShell";
import { OAuthButton } from "@/components/OAuthButton";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";

const schema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    email: z.email("Enter a valid email address"),
    password: z.string().min(1, "Password is required"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    role: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
type Values = z.infer<typeof schema>;

export default function Register() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const { register } = useAuth();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "student",
    },
  });

  const submit = async (values: Values) => {
    setError("");
    try {
      const result = await register(values);
      if (result.error) setError("Registration failed: " + result.error.message);
      else setSuccess(true);
    } catch {
      setError("Registration failed");
    }
  };

  if (success) {
    return (
      <AuthShell>
        <AuthStatus
          tone="success"
          title="Check Your Email!"
          message={
            <>
              We've sent a confirmation email to <strong>{form.getValues("email")}</strong>
            </>
          }
        >
          <p className={STATUS_INSTRUCTIONS}>
            Please click the link in the email to verify your account. Once verified, you can log in
            and complete your profile setup.
          </p>
          <Button asChild className={`${AUTH_SUBMIT} mb-6`}>
            <Link to="/login">Go to Login</Link>
          </Button>
          <p className="text-[0.9375rem] text-(--muted-ink)">
            Didn't receive the email? Check your spam folder or{" "}
            <Button
              type="button"
              variant="link"
              onClick={() => setSuccess(false)}
              className="h-auto p-0 text-[0.9375rem]"
            >
              try again
            </Button>
          </p>
        </AuthStatus>
      </AuthShell>
    );
  }

  return (
    <AuthShell logo>
      <h2 className={AUTH_TITLE}>Create Your Account</h2>
      <p className={AUTH_SUBTITLE}>Join UniqueBrains and start your journey</p>

      <AuthError>{error}</AuthError>

      <OAuthButton provider="google">Continue with Google</OAuthButton>

      <Divider />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6" noValidate>
          <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
            <TextField
              control={form.control}
              name="firstName"
              label="First Name"
              autoComplete="given-name"
            />
            <TextField
              control={form.control}
              name="lastName"
              label="Last Name"
              autoComplete="family-name"
            />
          </div>
          <TextField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />
          <TextField
            control={form.control}
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
          />
          <TextField
            control={form.control}
            name="confirmPassword"
            label="Confirm Password"
            type="password"
            autoComplete="new-password"
          />
          <Button type="submit" disabled={form.formState.isSubmitting} className={AUTH_SUBMIT}>
            Create Account
          </Button>
        </form>
      </Form>

      <AuthFooter>
        Already have an account?{" "}
        <Link to="/login" className={AUTH_LINK}>
          Sign in
        </Link>
      </AuthFooter>
    </AuthShell>
  );
}
