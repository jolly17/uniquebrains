import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { Card } from "@/components/ui/card";
import { safeNext } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { trackEvent } from "@/utils/analytics";

type Metadata = {
  given_name?: string;
  family_name?: string;
  full_name?: string;
  name?: string;
  avatar_url?: string;
  picture?: string;
  onboarded?: boolean;
};
type Profile = {
  role?: string;
  bio?: string | null;
  first_name?: string | null;
  neurodiversity_profile?: unknown[] | null;
};

const splitName = (m: Metadata) => {
  if (m.given_name) return [m.given_name, m.family_name || ""];
  const full = m.full_name || m.name;
  if (!full) return ["User", ""];
  const [first, ...rest] = full.split(" ");
  return [first || "User", rest.join(" ")];
};

// recovery links sign the user in asynchronously, wait for that before sending them on
const waitForSession = () =>
  new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Session establishment timed out")), 10000);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        clearTimeout(timeout);
        subscription.unsubscribe();
        resolve(session);
      }
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        clearTimeout(timeout);
        subscription.unsubscribe();
        resolve(session);
      }
    });
  });

export function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const run = async () => {
      try {
        const recovery =
          searchParams.get("type") === "recovery" ||
          localStorage.getItem("password_recovery_pending") === "true";
        if (recovery) {
          localStorage.removeItem("password_recovery_pending");
          try {
            await waitForSession();
            navigate("/auth/reset-password", { replace: true });
          } catch (err) {
            console.error("Failed to establish session for recovery:", err);
            navigate("/forgot-password", { replace: true });
          }
          return;
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const next = safeNext(searchParams.get("next"));
        const query = next ? `?next=${encodeURIComponent(next)}` : "";
        // no session when the email link was opened in another browser
        if (!session) return navigate(`/login${query}`);

        const uid = session.user.id;
        const meta = (session.user.user_metadata || {}) as Metadata;
        const onboarding = `/onboarding${query}`;
        let role = "student";
        if (sessionStorage.getItem("oauthPending")) {
          sessionStorage.removeItem("oauthPending");
          // the db trigger makes the profile, so go by the account's age
          const { created_at, last_sign_in_at = created_at } = session.user;
          if (Date.parse(last_sign_in_at) - Date.parse(created_at) < 10000) {
            // google can't carry a role, so set it on new accounts
            if (searchParams.get("role") === "instructor") {
              role = "instructor";
              const { error } = await supabase.from("profiles").update({ role }).eq("id", uid);
              if (error) throw error;
              // makes AuthContext reload the profile
              await supabase.auth.updateUser({ data: { role } });
            }
            trackEvent("sign_up_complete", { method: "google", role });
          } else trackEvent("login", { method: "google" });
        }
        let profile: Profile | null = null;
        let profileError: unknown = null;
        try {
          const res = await supabase.from("profiles").select("*").eq("id", uid).single();
          profile = res.data;
          profileError = res.error;
        } catch (err) {
          profileError = err;
        }

        if (!profile || profileError) {
          // first OAuth sign in, make their profile
          try {
            const [firstName, lastName] = splitName(meta);
            const { data: inserted, error: insertError } = await supabase
              .from("profiles")
              .insert({
                id: uid,
                email: session.user.email,
                first_name: firstName,
                last_name: lastName,
                role,
                avatar_url: meta.avatar_url || meta.picture || null,
                neurodiversity_profile: [],
                expertise: [],
              })
              .select();

            if (!insertError) {
              navigate(onboarding, {
                state: { userId: uid, userName: firstName },
                replace: true,
              });
              return;
            }
            if (insertError.code === "23505") {
              const { data: existing } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", uid)
                .single();
              // another tab created it first, use it as is
              profile = existing;
            } else {
              console.error("Error creating profile:", insertError);
            }
            if (!profile) profile = inserted?.[0] ?? null;
          } catch (err) {
            console.error("Insert error:", err);
          }
        }

        if (!meta.onboarded && !profile?.bio && !profile?.neurodiversity_profile?.length) {
          navigate(onboarding, {
            state: {
              userId: uid,
              userName: profile?.first_name || meta?.full_name?.split(" ")[0] || "there",
            },
            replace: true,
          });
          return;
        }

        navigate(next || "/", { replace: true });
      } catch (err) {
        console.error("Auth callback error:", err);
        setError((err as Error).message);
        setTimeout(() => navigate("/login"), 3000);
      }
    };

    run();
  }, [navigate, searchParams]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      {error ? (
        <Card
          variant="panel"
          role="alert"
          className="flex w-full max-w-md flex-col gap-4 p-6 text-center md:p-8"
        >
          <h1 className="text-2xl font-bold text-destructive md:text-3xl">Authentication error</h1>
          <p>{error}</p>
          <p className="text-muted-foreground">Redirecting to login...</p>
        </Card>
      ) : (
        <Card
          variant="panel"
          role="status"
          aria-live="polite"
          className="flex w-full max-w-md flex-col items-center gap-5 p-8 text-center"
        >
          <Loader2 aria-hidden="true" className="size-10 animate-spin motion-reduce:animate-none" />
          <p>Completing sign in...</p>
        </Card>
      )}
    </div>
  );
}
