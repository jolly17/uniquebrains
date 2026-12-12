import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { User } from "@supabase/supabase-js";

import { useUpdatePassword } from "@/apis/profile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { newPasswordSchema, type NewPasswordValues } from "@/schema/auth";

import { TextField } from "./text-field";

export function ChangePasswordCard({ user }: { user: User | null }) {
  const form = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });
  const [open, setOpen] = useState(false);
  const change = useUpdatePassword();
  const loading = change.isPending;
  const error =
    change.error && (change.error.message || "Failed to update password. Please try again.");

  const providers = user?.app_metadata?.providers as string[] | undefined;
  const provider = user?.app_metadata?.provider;
  // google-only accounts have no password yet, so they "set" rather than "change" one
  const googleOnly =
    (provider === "google" || !!providers?.includes("google")) &&
    !(provider === "email" || providers?.includes("email"));

  const close = () => {
    setOpen(false);
    form.reset();
    change.reset();
  };

  const submit = ({ newPassword }: NewPasswordValues) => {
    change.reset();
    change.mutate(newPassword, { onSuccess: close });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Password and security</CardTitle>
        <CardDescription className="text-base">
          {googleOnly
            ? "You signed in with Google. You can set a password below to also be able to sign in with your email and password."
            : "Change your account password. Your new password must be at least 8 characters long."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {open ? (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(submit, () => change.reset())}
              className="flex max-w-md flex-col gap-5"
            >
              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
              <TextField
                control={form.control}
                name="newPassword"
                label="New password"
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
              <TextField
                control={form.control}
                name="confirmPassword"
                label="Confirm new password"
                type="password"
                required
                minLength={8}
                placeholder="Repeat the password"
              />
              <div className="flex flex-wrap gap-3">
                <Button type="button" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={loading}>
                  {loading ? "Updating..." : googleOnly ? "Set password" : "Update password"}
                </Button>
              </div>
            </form>
          </Form>
        ) : (
          <Button type="button" variant="outline" onClick={() => setOpen(true)}>
            {googleOnly ? "Set password" : "Change password"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
