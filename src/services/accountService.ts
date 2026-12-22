import { callbackUrl } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export async function getFullName(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .single();
  if (error) throw error;
  return (data?.full_name ?? "") as string;
}

export async function updateProfile(userId: string, updates: Record<string, unknown>) {
  const { error } = await supabase.from("profiles").update(updates).eq("id", userId);
  if (error) throw error;
}

export async function reauthenticateWithGoogle() {
  sessionStorage.setItem("oauthPending", "true");
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl("/profile?tab=account&reauth=1"),
      queryParams: { access_type: "offline", prompt: "consent" },
      scopes: "email profile",
    },
  });
  if (error) throw error;
}

export async function deleteAccount({
  email,
  password,
}: {
  email?: string | null;
  password?: string;
}) {
  if (password !== undefined) {
    if (!email) throw new Error("Email address not found.");
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) throw new Error("Incorrect password. Please try again.");
  }

  const { data, error } = await supabase.functions.invoke("delete-account");
  if (error) {
    let message = error.message;
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) message = body.error;
    } catch {
      // fall back to default error message
    }
    throw new Error(message || "Failed to delete account. Please try again.");
  }

  await supabase.auth.signOut({ scope: "local" });
  return data;
}
