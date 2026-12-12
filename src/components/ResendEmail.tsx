import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { resendConfirmation } from "@/lib/auth";

// supabase allows one email a minute
const COOLDOWN = 60;

type Props = { email: string; next?: string | null; justSent?: boolean };

export function ResendEmail({ email, next, justSent }: Props) {
  const [wait, setWait] = useState(justSent ? COOLDOWN : 0);
  const resend = useMutation({
    mutationFn: () => resendConfirmation(email, next),
    onSuccess: () => setWait(COOLDOWN),
  });

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant="secondary"
        size="pill"
        className="w-full"
        disabled={wait > 0}
        isLoading={resend.isPending}
        onClick={() => resend.mutate()}
      >
        {wait ? `Resend email in ${wait}s` : "Resend email"}
      </Button>
      <p role="status" className="m-0 empty:hidden">
        {resend.isSuccess && `Sent a new link to ${email}.`}
      </p>
      {resend.error && (
        <p role="alert" className="m-0 font-medium text-destructive">
          {resend.error.message}
        </p>
      )}
    </div>
  );
}
