import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/admin", icon: "📊", label: "Dashboard", end: true },
  { to: "/admin/analytics", icon: "📈", label: "Analytics" },
  { to: "/admin/courses", icon: "📚", label: "Courses" },
  { to: "/admin/instructors", icon: "👨‍🏫", label: "Instructors" },
  { to: "/admin/students", icon: "👥", label: "Students" },
  { to: "/admin/enrollments", icon: "📝", label: "Enrollments" },
  { to: "/admin/topics", icon: "💬", label: "Community Topics" },
  { to: "/admin/sessions", icon: "🗓️", label: "Sessions" },
  { to: "/admin/care-resources", icon: "🗺️", label: "Care Resources" },
  { to: "/admin/benefits", icon: "🎟️", label: "Benefits" },
];

// the site header's mobile nav-link rules leaked in too: square corners and a bottom border
const NAV_LINK =
  "flex w-full items-center gap-3 rounded-md border-l-3 border-transparent px-6 py-3.5 font-medium text-(--text-secondary) no-underline transition-all duration-200 hover:bg-[rgba(79,70,229,0.05)] hover:text-(--primary-color) max-md:rounded-none max-md:border-b max-md:border-b-(--border-color)";

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { profile } = useAuth();
  const navigate = useNavigate();
  const close = () => setOpen(false);

  return (
    <div className="flex min-h-screen bg-[#f5f5f5] dark:bg-[#111827]">
      <div className="fixed inset-x-0 top-0 z-[999] hidden h-[60px] items-center border-b border-(--border-color) bg-white px-4 max-md:flex dark:bg-[#1f2937]">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setOpen(!open)}
          className="mr-4 flex cursor-pointer flex-col gap-1 border-none bg-transparent p-2"
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="block h-[3px] w-6 rounded-[2px] bg-(--primary-color) transition-all duration-300"
            />
          ))}
        </button>
        <h1 className="m-0 text-[1.25rem] text-(--text-primary)">Admin Dashboard</h1>
      </div>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-[1000] flex w-[280px] flex-col overflow-y-auto border-r border-(--border-color) bg-white transition-transform duration-300 ease-in-out max-lg:w-[240px] max-md:w-[280px] max-md:-translate-x-full dark:border-[#374151] dark:bg-[#1f2937]",
          open && "max-md:translate-x-0",
        )}
      >
        <div className="flex items-center justify-between border-b border-(--border-color) px-6 pt-8 pb-4 dark:border-[#374151]">
          <h2 className="m-0 text-[1.5rem] text-(--primary-color)">Admin Panel</h2>
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            className="hidden size-8 cursor-pointer border-none bg-transparent p-0 text-[2rem] leading-none text-(--text-secondary) hover:text-(--text-primary) max-md:block"
          >
            ×
          </button>
        </div>

        <div className="flex items-center gap-4 border-b border-(--border-color) p-6 dark:border-[#374151]">
          <div className="flex size-12 items-center justify-center rounded-full bg-(--primary-color) text-[1.25rem] font-semibold text-white">
            {profile?.first_name?.[0] || "A"}
          </div>
          <div className="flex-1">
            <p className="m-0 mb-1 font-semibold text-(--text-primary)">
              {profile?.first_name} {profile?.last_name}
            </p>
            <p className="m-0 text-[0.875rem] text-(--text-secondary)">Administrator</p>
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
                cn(
                  NAV_LINK,
                  isActive &&
                    "border-l-(--primary-color) bg-[rgba(79,70,229,0.1)] text-(--primary-color) hover:bg-[rgba(79,70,229,0.1)]",
                )
              }
            >
              <span className="text-[1.25rem]">{l.icon}</span>
              <span>{l.label}</span>
            </NavLink>
          ))}

          <div className="mx-6 my-4 h-px bg-(--border-color)" />

          <button
            type="button"
            onClick={() => {
              close();
              navigate("/");
            }}
            className={cn(
              NAV_LINK,
              "cursor-pointer border-0 bg-transparent text-left font-[family-name:inherit] text-[length:inherit] max-md:border-b-0",
            )}
          >
            <span className="text-[1.25rem]">🏠</span>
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
