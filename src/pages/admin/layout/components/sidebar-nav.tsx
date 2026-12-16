import { NavLink, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  HeartPulse,
  Flag,
  Home,
  MessageSquareText,
  Ticket,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const LINKS: { to: string; icon: LucideIcon; label: string; end?: boolean }[] = [
  { to: "/admin", icon: BarChart3, label: "Dashboard", end: true },
  { to: "/admin/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/admin/courses", icon: BookOpen, label: "Courses" },
  { to: "/admin/instructors", icon: GraduationCap, label: "Teachers with courses" },
  { to: "/admin/students", icon: UsersRound, label: "Members" },
  { to: "/admin/enrollments", icon: ClipboardList, label: "Enrollments" },
  { to: "/admin/topics", icon: MessageSquareText, label: "Community topics" },
  { to: "/admin/sessions", icon: CalendarDays, label: "Sessions" },
  { to: "/admin/care-resources", icon: HeartPulse, label: "Care resources" },
  { to: "/admin/claims", icon: BadgeCheck, label: "Professional claims" },
  { to: "/admin/reports", icon: Flag, label: "Reports" },
  { to: "/admin/benefits", icon: Ticket, label: "Benefits" },
];

const NAV_LINK =
  "flex w-full items-center justify-start gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-muted hover:text-foreground";

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { profile } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="border-b border-border px-5 py-5">
        <p className="text-xl font-semibold">Admin</p>
      </div>

      <div className="flex items-center gap-3 border-b border-border p-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
          {profile?.first_name?.[0] || "A"}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {profile?.first_name} {profile?.last_name}
          </p>
          <p className="text-sm text-muted-foreground">Administrator</p>
        </div>
      </div>

      <nav aria-label="Admin" className="flex-1 space-y-1 p-3">
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(NAV_LINK, isActive && "bg-secondary text-foreground hover:bg-secondary")
            }
          >
            <l.icon aria-hidden="true" className="size-4" />
            <span>{l.label}</span>
          </NavLink>
        ))}

        <div className="mx-2 my-3 h-px bg-border" />

        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            onNavigate?.();
            navigate("/");
          }}
          className={NAV_LINK}
        >
          <Home aria-hidden="true" className="size-4" />
          <span>Back to site</span>
        </Button>
      </nav>
    </div>
  );
}
