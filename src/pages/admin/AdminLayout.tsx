import {
  CalendarDots,
  ChartBar,
  ChartLineUp,
  Chalkboard,
  ChatCircleText,
  House,
  MapTrifold,
  NotePencil,
  BookOpenText,
  Users,
  type Icon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const LINKS: { to: string; icon: Icon; label: string; end?: boolean }[] = [
  { to: "/admin", icon: ChartBar, label: "Dashboard", end: true },
  { to: "/admin/analytics", icon: ChartLineUp, label: "Analytics" },
  { to: "/admin/courses", icon: BookOpenText, label: "Courses" },
  { to: "/admin/instructors", icon: Chalkboard, label: "Instructors" },
  { to: "/admin/students", icon: Users, label: "Students" },
  { to: "/admin/enrollments", icon: NotePencil, label: "Enrollments" },
  { to: "/admin/topics", icon: ChatCircleText, label: "Community Topics" },
  { to: "/admin/sessions", icon: CalendarDots, label: "Sessions" },
  { to: "/admin/care-resources", icon: MapTrifold, label: "Care Resources" },
];

const NAV_LINK =
  "flex w-full items-center gap-3 rounded-lg px-4 py-2.5 font-semibold text-(--muted-ink) no-underline hover:bg-(--surface-2) hover:text-(--ink) max-md:rounded-none";

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { profile } = useAuth();
  const navigate = useNavigate();
  const close = () => setOpen(false);

  return (
    <div className="flex min-h-screen bg-(--page)">
      <div className="fixed inset-x-0 top-0 z-[999] hidden h-[60px] items-center border-b border-(--line) bg-(--surface) px-4 max-md:flex">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setOpen(!open)}
          className="mr-4 flex cursor-pointer flex-col gap-1 border-none bg-transparent p-2"
        >
          {[0, 1, 2].map((i) => (
            <span key={i} className="block h-[3px] w-6 rounded-[2px] bg-(--ink)" />
          ))}
        </button>
        <h1 className="m-0 text-[1.25rem]">Admin Dashboard</h1>
      </div>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-[1000] flex w-[280px] flex-col overflow-y-auto border-r-[1.5px] border-(--line) bg-(--surface) transition-transform duration-200 max-lg:w-[240px] max-md:w-[280px] max-md:-translate-x-full",
          open && "max-md:translate-x-0",
        )}
      >
        <div className="flex items-center justify-between border-b-[1.5px] border-(--line) px-5 pt-6 pb-4">
          <h2 className="m-0 text-[1.25rem] text-(--brand-ink)">Admin Panel</h2>
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            className="hidden size-8 cursor-pointer border-none bg-transparent p-0 text-[2rem] leading-none text-(--muted-ink) hover:text-(--ink) max-md:block"
          >
            ×
          </button>
        </div>

        <div className="flex items-center gap-3 border-b-[1.5px] border-(--line) p-5">
          <div className="flex size-10 items-center justify-center rounded-full bg-(--brand) text-[1.125rem] font-bold text-(--on-brand)">
            {profile?.first_name?.[0] || "A"}
          </div>
          <div className="flex-1">
            <p className="m-0 mb-0.5 font-bold text-(--ink)">
              {profile?.first_name} {profile?.last_name}
            </p>
            <p className="m-0 text-[0.9375rem] text-(--muted-ink)">Administrator</p>
          </div>
        </div>

        <nav className="flex-1 py-4">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              data-slot="nav-link"
              onClick={close}
              className={({ isActive }) =>
                cn(NAV_LINK, isActive && "bg-(--brand-tint) font-bold text-(--brand-ink)")
              }
            >
              <l.icon weight="duotone" size={20} />
              <span>{l.label}</span>
            </NavLink>
          ))}

          <div className="mx-5 my-3 h-px bg-(--line)" />

          <button
            type="button"
            onClick={() => {
              close();
              navigate("/");
            }}
            className={cn(
              NAV_LINK,
              "cursor-pointer border-0 bg-transparent text-left font-[inherit] text-[length:inherit]",
            )}
          >
            <House weight="duotone" size={20} />
            <span>Back to Site</span>
          </button>
        </nav>
      </aside>

      {open && (
        <div className="fixed inset-0 z-[999] hidden bg-black/50 max-md:block" onClick={close} />
      )}

      <main className="ml-[280px] min-h-screen flex-1 p-8 max-lg:ml-[240px] max-md:ml-0 max-md:p-4 max-md:pt-[76px]">
        <Outlet />
      </main>
    </div>
  );
}
