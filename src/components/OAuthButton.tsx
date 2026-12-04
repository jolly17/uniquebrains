import type { ReactNode } from "react";

import { supabase } from "@/lib/supabase";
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
      alert(`Failed to sign in with ${provider}: ${(err as Error).message}`);
    }
  };

  return (
    <button
      type="button"
      onClick={signIn}
      className={cn(
        "flex w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-[#e0e0e0] bg-white px-6 py-3 text-[16px] font-medium text-[#333] transition-all duration-200 hover:-translate-y-px hover:bg-[#f5f5f5] hover:shadow-[0_2px_8px_rgba(0,0,0,0.1)] active:translate-y-0 active:shadow-[0_1px_4px_rgba(0,0,0,0.1)] dark:border-[#374151] dark:bg-[#1f2937] dark:text-[#e5e7eb] dark:hover:border-[#374151] dark:hover:bg-[#374151]",
        provider === "google" ? "hover:border-[#4285f4]" : "hover:border-[#333]",
        className,
      )}
    >
      {children}
    </button>
  );
}
