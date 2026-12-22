import { BookOpen, Bell, HeartPulse, MessageSquareText, UserRound, type LucideIcon } from "lucide-react";
import { NavLink, Navigate, Outlet, useSearchParams } from "react-router-dom";

import { cn } from "cn";

// one dashboard for every member, laid out like /admin: a menu on the left, the page on the right
const LINKS: { to: string; icon: LucideIcon; label: string }[] = [
  { to: "/dashboard/courses", icon: BookOpen, label: "Courses" },
  { to: "/dashboard/community", icon: MessageSquareText, label: "Community" },
  { to: "/dashboard/care", icon: HeartPulse, label: "Care" },
  { to: "/dashboard/profile", icon: UserRound, label: "Profile settings" },
  { to: "/dashboard/notifications", icon: Bell, label: "Notification settings" },
];

const NAV_LINK =
  "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-base font-medium text-muted-foreground no-underline transition-colors hover:bg-muted hover:text-foreground";

export default function DashboardLayout() {
  return (
    <div className="mx-auto w-full max-w-page lg:flex lg:gap-2 lg:px-12">
      <nav
        aria-label="Dashboard"
        className="flex flex-wrap gap-1 border-b border-border px-4 py-3 sm:px-6 lg:sticky lg:top-24 lg:w-60 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:self-start lg:border-b-0 lg:px-0 lg:py-12"
      >
        <p className="mb-2 hidden px-3 text-sm font-bold tracking-widest text-muted-foreground uppercase lg:block">
          Dashboard
        </p>
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              cn(NAV_LINK, isActive && "bg-secondary text-foreground hover:bg-secondary")
            }
          >
            <l.icon aria-hidden="true" className="size-4" />
            <span className="whitespace-nowrap">{l.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}

// /dashboard on its own, and old ?tab= links from the earlier tabbed page
export function DashboardHome() {
  const [params] = useSearchParams();
  const tab = params.get("tab");
  if (tab === "teach") return <Navigate to="/dashboard/courses?as=teach" replace />;
  if (tab === "saved") return <Navigate to="/dashboard/care" replace />;
  if (tab === "community") return <Navigate to="/dashboard/community" replace />;
  return <Navigate to="/dashboard/courses" replace />;
}
