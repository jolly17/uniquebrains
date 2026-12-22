import { zodResolver } from "@hookform/resolvers/zod";
import type { User } from "@supabase/supabase-js";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { useDeleteAccount, useReauthenticateWithGoogle } from "@/apis/profile";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";
import { deleteAccountSchema, type DeleteAccountValues } from "@/schema/auth";

import { TextField } from "./text-field";

const REAUTH_WINDOW_MS = 5 * 60 * 1000;
// dark --destructive is light orange (#fb923c); pair with dark ink for crisp AA+ contrast
const DESTRUCTIVE_CTA =
  "font-semibold dark:bg-destructive dark:text-primary-foreground dark:hover:bg-destructive/90";

export function DeleteAccountCard({ user }: { user: User | null }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { logout } = useAuth();

  const providers = user?.app_metadata?.providers as string[] | undefined;
  const provider = user?.app_metadata?.provider;
  const googleOnly =
    (provider === "google" || !!providers?.includes("google")) &&
    !(provider === "email" || providers?.includes("email"));

  const reauthParam = searchParams.get("reauth") === "1";
  const lastSignInMs = user?.last_sign_in_at ? Date.parse(user.last_sign_in_at) : 0;
  const [now] = useState(() => Date.now());
  const freshlyAuthedWithGoogle =
    googleOnly && (reauthParam || (lastSignInMs > 0 && now - lastSignInMs < REAUTH_WINDOW_MS));

  const [open, setOpen] = useState(reauthParam);
  const del = useDeleteAccount();
  const reauth = useReauthenticateWithGoogle();
  const busy = del.isPending || reauth.isPending;

  const form = useForm<DeleteAccountValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: "", confirmation: "" as "DELETE" },
  });

  const error =
    (del.error && (del.error.message || "Could not delete your account. Please try again.")) ||
    (reauth.error && (reauth.error.message || "Could not verify with Google. Please try again."));

  const close = () => {
    setOpen(false);
    form.reset();
    del.reset();
    reauth.reset();
  };

  const submit = ({ password }: DeleteAccountValues) => {
    if (!googleOnly && !password?.trim()) {
      form.setError("password", { message: "Password is required." });
      return;
    }
    del.reset();
    del.mutate(
      {
        email: user?.email,
        password: googleOnly ? undefined : password,
      },
      {
        onSuccess: async () => {
          await logout();
          toast.success("Account deleted");
          navigate("/", { replace: true });
        },
      },
    );
  };

  const canConfirmDelete = !googleOnly || freshlyAuthedWithGoogle;

  return (
    <>
      <Card className="gap-4 border-destructive/50 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <CardHeader className="min-w-0 flex-1 gap-1.5 sm:pr-0">
          <CardTitle className="text-xl text-destructive">Delete account</CardTitle>
          <CardDescription className="max-w-prose text-base leading-relaxed">
            Erase your account and personal details forever. Your posts, replies, and reviews stay
            visible as &ldquo;Deleted member&rdquo;.
          </CardDescription>
        </CardHeader>
        <CardContent className="shrink-0 sm:pl-0">
          <Button
            type="button"
            variant="destructive"
            className={DESTRUCTIVE_CTA}
            onClick={() => setOpen(true)}
          >
            Delete account
          </Button>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : !busy && close())}>
        <DialogContent className="gap-4 rounded-xl p-5 sm:max-w-md sm:p-6" showCloseButton={!busy}>
          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="pr-6 text-xl">Delete your account?</DialogTitle>
            <DialogDescription className="max-w-prose text-sm leading-relaxed">
              This erases your account and personal details forever. Your posts, replies, and
              reviews stay visible as &ldquo;Deleted member&rdquo;, and you cannot undo this.
            </DialogDescription>
          </DialogHeader>

          {canConfirmDelete ? (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(submit, () => del.reset())}
                className="flex flex-col gap-3.5"
              >
                {error && (
                  <Alert variant="destructive" className="px-3.5 py-2.5 text-sm leading-snug">
                    {error}
                  </Alert>
                )}

                {googleOnly && freshlyAuthedWithGoogle && (
                  <Alert className="px-3.5 py-2.5 text-sm">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    <p className="leading-snug">
                      Google verified your account. Type <strong>DELETE</strong> to confirm.
                    </p>
                  </Alert>
                )}

                {!googleOnly && (
                  <TextField
                    control={form.control}
                    name="password"
                    label="Current password"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                  />
                )}

                <TextField
                  control={form.control}
                  name="confirmation"
                  label="Type DELETE to confirm"
                  autoComplete="off"
                  required
                  placeholder="DELETE"
                />

                <DialogFooter className="pt-1">
                  <Button type="button" variant="outline" onClick={close} disabled={busy}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    className={DESTRUCTIVE_CTA}
                    isLoading={del.isPending}
                  >
                    {del.isPending ? "Deleting..." : "Delete account"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          ) : (
            <div className="flex flex-col gap-4">
              {error && (
                <Alert variant="destructive" className="px-3.5 py-2.5 text-sm leading-snug">
                  {error}
                </Alert>
              )}

              <Alert className="px-3.5 py-2.5 text-sm">
                <p className="leading-relaxed">
                  Confirm your identity with Google before you delete your account.
                </p>
              </Alert>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={close} disabled={busy}>
                  Cancel
                </Button>
                <Button type="button" isLoading={reauth.isPending} onClick={() => reauth.mutate()}>
                  {reauth.isPending ? "Redirecting..." : "Verify with Google"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
