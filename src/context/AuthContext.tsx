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
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/profile";
import { trackEvent } from "@/utils/analytics";

export type ChildStudent = {
  id: string;
  first_name: string;
  last_name?: string;
  age?: number | null;
  neurodiversity_profile?: string[] | null;
  other_needs?: string | null;
  enrolledCourses?: unknown[];
};

type NewStudent = {
  firstName: string;
  lastName?: string;
  age: string;
  dateOfBirth?: string;
  gradeLevel?: string;
  neurodiversityProfile: string[];
  otherNeeds: string;
  interests?: string[];
  bio?: string;
};

type AuthError = { message?: string } | null;

export type AuthContextValue = {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  students: ChildStudent[];
  // a parent can act as one of their child students
  activeStudent: ChildStudent | null;
  addStudent: (data: NewStudent) => Promise<{ student?: ChildStudent; error: string | null }>;
  updateStudent: (
    id: string,
    updates: Partial<ChildStudent>,
  ) => Promise<{ student?: ChildStudent; error: string | null }>;
  deleteStudent: (id: string) => Promise<{ error: string | null }>;
  switchStudent: (id: string | null) => void;
  login: (
    email: string,
    password: string,
  ) => Promise<{ user?: User | null; profile?: Profile | null; error: AuthError }>;
  register: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: string;
    next?: string | null;
  }) => Promise<{ user?: User | null; error: AuthError }>;
  logout: () => Promise<{ error: AuthError }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const errorText = (err: unknown) => (err as Error).message;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [students, setStudents] = useState<ChildStudent[]>([]);
  const [activeStudent, setActiveStudent] = useState<ChildStudent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async (u: User) => {
      const { profile } = await getCurrentUserProfile();
      if (!profile) return;
      setProfile(profile);
      setSentryUser({ id: u.id, email: u.email, role: profile.role });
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
        setStudents([]);
        setActiveStudent(null);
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
    if (user?.identities?.length)
      trackEvent("sign_up_complete", { method: "email", role: data.role ?? "student" });
    setUser(user);
    setSession(session);
    if (user) {
      const { profile } = await getCurrentUserProfile();
      setProfile(profile);
    }
    return { user, error: null };
  };

  const parentOnly = (action: string) => {
    if (user && profile?.role === "parent") return null;
    const msg = `Only parents can ${action} students`;
    console.error(msg);
    return msg;
  };

  const addStudent: AuthContextValue["addStudent"] = async (data) => {
    const denied = parentOnly("add");
    if (denied) return { error: denied };
    try {
      const { data: student, error } = await supabase
        .from("students")
        .insert([
          {
            parent_id: user!.id,
            first_name: data.firstName,
            last_name: profile?.last_name || data.lastName || "Student",
            age: parseInt(data.age),
            date_of_birth: data.dateOfBirth || null,
            grade_level: data.gradeLevel || null,
            neurodiversity_profile: data.neurodiversityProfile || [],
            other_needs: data.otherNeeds || null,
            interests: data.interests || [],
            bio: data.bio || null,
          },
        ])
        .select()
        .single();
      if (error) {
        console.error("Error creating student:", error);
        return { error: error.message };
      }
      const next = [...students, student as ChildStudent];
      setStudents(next);
      if (next.length === 1) setActiveStudent(student as ChildStudent);
      return { student: student as ChildStudent, error: null };
    } catch (err) {
      console.error("Student creation error:", err);
      return { error: errorText(err) };
    }
  };

  const updateStudent: AuthContextValue["updateStudent"] = async (id, updates) => {
    const denied = parentOnly("update");
    if (denied) return { error: denied };
    try {
      const { data, error } = await supabase
        .from("students")
        .update(updates)
        .eq("id", id)
        .eq("parent_id", user!.id)
        .select()
        .single();
      if (error) {
        console.error("Error updating student:", error);
        return { error: error.message };
      }
      const student = data as ChildStudent;
      setStudents(students.map((s) => (s.id === id ? student : s)));
      if (activeStudent?.id === id) setActiveStudent(student);
      return { student, error: null };
    } catch (err) {
      console.error("Student update error:", err);
      return { error: errorText(err) };
    }
  };

  const deleteStudent: AuthContextValue["deleteStudent"] = async (id) => {
    const denied = parentOnly("delete");
    if (denied) return { error: denied };
    try {
      const { error } = await supabase
        .from("students")
        .delete()
        .eq("id", id)
        .eq("parent_id", user!.id);
      if (error) {
        console.error("Error deleting student:", error);
        return { error: error.message };
      }
      const next = students.filter((s) => s.id !== id);
      setStudents(next);
      if (activeStudent?.id === id) setActiveStudent(next[0] || null);
      return { error: null };
    } catch (err) {
      console.error("Student deletion error:", err);
      return { error: errorText(err) };
    }
  };

  const switchStudent = (id: string | null) => {
    if (id === null) return setActiveStudent(null);
    const student = students.find((s) => s.id === id);
    if (student) setActiveStudent(student);
    else console.error("Student not found with ID:", id);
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
    setStudents([]);
    setActiveStudent(null);
    return { error: null };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        students,
        activeStudent,
        loading,
        login,
        register,
        logout,
        addStudent,
        updateStudent,
        deleteStudent,
        switchStudent,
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
