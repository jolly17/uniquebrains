import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/profile";

// these helpers never throw, they hand back { error } like supabase does
type Failure = { message: string };
const fail = (message: string): Failure => ({ message });
const caught = (label: string, err: unknown) => {
  console.error(label, err);
  return err as Failure;
};

// same-site paths only, anyone can edit the url
export const safeNext = (next?: string | null) => {
  if (!next?.startsWith("/")) return null;
  const url = new URL(next, window.location.origin);
  const path = url.pathname + url.search + url.hash;
  return url.origin === window.location.origin && !path.startsWith("//") ? path : null;
};

// where google and the confirmation email land. supabase's allow list has to cover the query
export const callbackUrl = (next?: string | null, role?: string) => {
  const url = new URL("/auth/callback", window.location.origin);
  if (next) url.searchParams.set("next", next);
  if (role === "instructor") url.searchParams.set("role", role);
  return url.toString();
};

type SignUpInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: string;
  next?: string | null;
};

export async function signUp({
  email,
  password,
  firstName,
  lastName,
  role = "student",
  next,
}: SignUpInput) {
  const none = { user: null, session: null };
  try {
    if (!email || !password || !firstName || !lastName) {
      return { ...none, error: fail("All fields are required") };
    }
    if (password.length < 8) {
      return { ...none, error: fail("Password must be at least 8 characters long") };
    }
    if (!["instructor", "student"].includes(role)) {
      return {
        ...none,
        error: fail("Invalid role specified. Only students and instructors can create accounts."),
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { first_name: firstName, last_name: lastName, role },
        emailRedirectTo: callbackUrl(next),
      },
    });
    if (error) return { ...none, error };

    // a db trigger normally makes the profile, this covers it if not. duplicates are fine
    if (data.user) {
      const { error: profileError } = await supabase.from("profiles").insert({
        id: data.user.id,
        email,
        first_name: firstName,
        last_name: lastName,
        role,
      });
      if (profileError && profileError.code !== "23505") {
        console.error("Error creating profile:", profileError);
      }
    }
    return { user: data.user, session: data.session, error: null };
  } catch (err) {
    return { ...none, error: caught("Sign up error:", err) };
  }
}

export async function resendConfirmation(email: string, next?: string | null) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: callbackUrl(next) },
  });
  if (error) throw error;
}

export async function signIn(email: string, password: string) {
  const none = { user: null, session: null, profile: null };
  try {
    if (!email || !password) return { ...none, error: fail("Email and password are required") };

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ...none, error };

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single<Profile>();
    if (profileError) {
      console.error("Error fetching profile:", profileError);
      return {
        user: data.user,
        session: data.session,
        profile: null,
        error: fail("Profile not found"),
      };
    }
    return { user: data.user, session: data.session, profile, error: null };
  } catch (err) {
    return { ...none, error: caught("Sign in error:", err) };
  }
}

export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    return { error };
  } catch (err) {
    return { error: caught("Sign out error:", err) };
  }
}

export async function resetPassword(email: string) {
  try {
    if (!email) return { error: fail("Email is required") };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
    });
    return { error: error || null };
  } catch (err) {
    return { error: caught("Password reset error:", err) };
  }
}

export async function updatePassword(newPassword: string) {
  try {
    if (!newPassword) return { error: fail("New password is required") };
    if (newPassword.length < 8) {
      return { error: fail("Password must be at least 8 characters long") };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error: error || null };
  } catch (err) {
    return { error: caught("Update password error:", err) };
  }
}

export async function getCurrentSession() {
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error) return { session: null, user: null, error };
    return { session, user: session?.user || null, error: null };
  } catch (err) {
    return { session: null, user: null, error: caught("Get session error:", err) };
  }
}

export async function getCurrentUserProfile() {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return { profile: null, error: userError || fail("Not authenticated") };

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single<Profile>();
    if (error) return { profile: null, error };
    return { profile, error: null };
  } catch (err) {
    return { profile: null, error: caught("Get profile error:", err) };
  }
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
) {
  return supabase.auth.onAuthStateChange(callback).data.subscription;
}
