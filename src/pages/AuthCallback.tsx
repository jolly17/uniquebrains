import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { supabase } from "@/lib/supabase";

type Metadata = {
  given_name?: string;
  family_name?: string;
  full_name?: string;
  name?: string;
  avatar_url?: string;
  picture?: string;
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

const takeRolePreference = () => {
  const role = localStorage.getItem("oauth_role_preference") || "student";
  localStorage.removeItem("oauth_role_preference");
  return role;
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

const CARD =
  "max-w-[400px] rounded-xl bg-white p-10 text-center shadow-[0_10px_40px_rgba(0,0,0,0.1)] dark:bg-[#1f2937] dark:text-[#e0e0e0] [&_p]:mt-4 [&_p]:text-[16px] [&_p]:text-[#666] dark:[&_p]:text-[#b0b0b0]";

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
        if (!session) return navigate("/login");

        const uid = session.user.id;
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
            const meta = (session.user.user_metadata || {}) as Metadata;
            const [firstName, lastName] = splitName(meta);
            const preferredRole = takeRolePreference();
            const { data: inserted, error: insertError } = await supabase
              .from("profiles")
              .insert({
                id: uid,
                email: session.user.email,
                first_name: firstName,
                last_name: lastName,
                role: preferredRole,
                avatar_url: meta.avatar_url || meta.picture || null,
                neurodiversity_profile: [],
                expertise: [],
              })
              .select();

            if (!insertError) {
              navigate("/onboarding", {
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
              profile = existing;
              if (
                profile &&
                profile.role !== "instructor" &&
                profile.role !== "student" &&
                preferredRole !== profile.role
              ) {
                const { error: updateError } = await supabase
                  .from("profiles")
                  .update({ role: preferredRole })
                  .eq("id", uid);
                if (updateError) console.error("Failed to update profile role:", updateError);
                else profile.role = preferredRole;
              }
            } else {
              console.error("Error creating profile:", insertError);
            }
            if (!profile) profile = inserted?.[0] ?? null;
          } catch (err) {
            console.error("Insert error:", err);
          }
        } else if (profile.role !== "instructor" && profile.role !== "student") {
          const preferredRole = takeRolePreference();
          if (preferredRole !== "student") {
            try {
              const { error: updateError } = await supabase
                .from("profiles")
                .update({ role: preferredRole })
                .eq("id", uid);
              if (updateError) console.error("Failed to update profile role:", updateError);
              else profile.role = preferredRole;
            } catch (err) {
              console.error("Update error:", err);
            }
          }
        }

        if (!profile?.bio && !profile?.neurodiversity_profile?.length) {
          const meta = session.user.user_metadata as Metadata;
          navigate("/onboarding", {
            state: {
              userId: uid,
              userName: profile?.first_name || meta?.full_name?.split(" ")[0] || "there",
            },
            replace: true,
          });
          return;
        }

        const redirect = localStorage.getItem("oauthRedirectUrl");
        if (redirect) {
          localStorage.removeItem("oauthRedirectUrl");
          sessionStorage.removeItem("redirectAfterLogin");
        }
        navigate(redirect || "/", { replace: true });
      } catch (err) {
        console.error("Auth callback error:", err);
        setError((err as Error).message);
        setTimeout(() => navigate("/login"), 3000);
      }
    };

    run();
  }, [navigate, searchParams]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-135 from-[#667eea] to-[#764ba2]">
      {error ? (
        <div className={CARD}>
          <h2 className="mb-4 text-[24px] font-bold text-[#e53e3e] max-md:text-[1.35rem]!">
            Authentication Error
          </h2>
          <p>{error}</p>
          <p>Redirecting to login...</p>
        </div>
      ) : (
        <div className={CARD}>
          <div className="mx-auto size-12 animate-spin rounded-full border-4 border-[#f3f3f3] border-t-[#667eea] dark:border-[#444] dark:border-t-[#667eea]" />
          <p>Completing sign in...</p>
        </div>
      )}
    </div>
  );
}
