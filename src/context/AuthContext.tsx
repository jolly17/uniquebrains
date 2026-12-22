import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";

import {
  signIn as authSignIn,
  signOut as authSignOut,
  signUp as authSignUp,
  getCurrentSession,
  getCurrentUserProfile,
  onAuthStateChange,
} from "@/lib/auth";
import { setSentryUser } from "@/lib/sentry";
import type { Profile } from "@/types/profile";
import { trackEvent } from "@/utils/analytics";

type AuthError = { message?: string } | null;

export type AuthContextValue = {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  login: (
    email: string,
    password: string,
  ) => Promise<{ user?: User | null; profile?: Profile | null; error: AuthError }>;
  register: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    next?: string | null;
  }) => Promise<{ user?: User | null; error: AuthError }>;
  logout: () => Promise<{ error: AuthError }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async (u: User) => {
      const { profile } = await getCurrentUserProfile();
      if (!profile) return;
      setProfile(profile);
      setSentryUser({ id: u.id, role: profile.role });
    };

    getCurrentSession().then(async ({ session, user }) => {
      if (session && user) {
        setSession(session);
        setUser(user);
        await loadProfile(user);
      }
      setLoading(false);
    });

    const subscription = onAuthStateChange((_event: string, session: Session | null) => {
      setSession(session);
      setUser(session?.user || null);
      if (session?.user) {
        loadProfile(session.user);
      } else {
        setProfile(null);
      }
    });

    return () => subscription?.unsubscribe();
  }, []);

  const login: AuthContextValue["login"] = async (email, password) => {
    const { user, session, profile, error } = await authSignIn(email, password);
    if (error) {
      console.error("Login error:", error);
      return { error };
    }
    setUser(user);
    setSession(session);
    setProfile(profile);
    trackEvent("login", { method: "email" });
    return { user, profile, error: null };
  };

  const register: AuthContextValue["register"] = async (data) => {
    const { user, session, error } = await authSignUp(data);
    if (error) {
      console.error("Registration error:", error);
      return { error };
    }
    // supabase returns a user with no identities when the email is already taken
    if (user?.identities?.length) trackEvent("sign_up_complete", { method: "email" });
    setUser(user);
    setSession(session);
    if (user) {
      const { profile } = await getCurrentUserProfile();
      setProfile(profile);
    }
    return { user, error: null };
  };

  const logout = async () => {
    const { error } = await authSignOut();
    if (error) {
      console.error("Logout error:", error);
      return { error };
    }
    setSentryUser(null);
    setUser(null);
    setSession(null);
    setProfile(null);
    return { error: null };
  };

  const refreshProfile = async () => {
    const { profile: fresh } = await getCurrentUserProfile();
    if (fresh) {
      setProfile(fresh);
      setSentryUser({ id: fresh.id, role: fresh.role });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        refreshProfile,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
