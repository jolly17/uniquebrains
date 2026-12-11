import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  HeartPulse,
  Home,
  Menu,
  MessageSquareText,
  Ticket,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const LINKS: { to: string; icon: LucideIcon; label: string; end?: boolean }[] = [
  { to: "/admin", icon: BarChart3, label: "Dashboard", end: true },
  { to: "/admin/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/admin/courses", icon: BookOpen, label: "Courses" },
  { to: "/admin/instructors", icon: GraduationCap, label: "Instructors" },
  { to: "/admin/students", icon: UsersRound, label: "Students" },
  { to: "/admin/enrollments", icon: ClipboardList, label: "Enrollments" },
  { to: "/admin/topics", icon: MessageSquareText, label: "Community topics" },
  { to: "/admin/sessions", icon: CalendarDays, label: "Sessions" },
  { to: "/admin/care-resources", icon: HeartPulse, label: "Care resources" },
  { to: "/admin/benefits", icon: Ticket, label: "Benefits" },
];

const NAV_LINK =
  "flex w-full items-center justify-start gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-muted hover:text-foreground";

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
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

export default function AdminLayout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
        >
          <Menu aria-hidden="true" />
        </Button>
        <p className="text-lg font-semibold">Admin</p>
      </header>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0 lg:hidden">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          <SheetDescription className="sr-only">Admin navigation</SheetDescription>
          <SidebarNav onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-card lg:block">
        <SidebarNav />
      </aside>

      <main className="min-w-0 flex-1 px-4 pt-20 pb-8 sm:px-6 lg:ml-64 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
