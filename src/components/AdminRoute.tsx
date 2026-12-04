import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (profile?.role !== "admin") {
    // the home page picks this up and shows it
    sessionStorage.setItem(
      "unauthorized_message",
      "You do not have permission to access the admin dashboard.",
    );
    return <Navigate to="/" replace />;
  }
  return children;
}
