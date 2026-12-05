import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Provider = "google" | "github";

export function OAuthButton({
  provider,
  children,
  className,
}: {
  provider: Provider;
  children: ReactNode;
  className?: string;
}) {
  const signIn = async () => {
    try {
      const redirectUrl = sessionStorage.getItem("redirectAfterLogin");
      if (redirectUrl) localStorage.setItem("oauthRedirectUrl", redirectUrl);

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { access_type: "offline", prompt: "consent" },
          ...(provider === "google" && { scopes: "email profile" }),
        },
      });
      if (error) throw error;
    } catch (err) {
      console.error(`OAuth ${provider} error:`, err);
      toast.error(`Failed to sign in with ${provider}: ${(err as Error).message}`);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={signIn}
      className={cn(BTN_LIP.outline, "w-full", className)}
    >
      {children}
    </Button>
  );
}
