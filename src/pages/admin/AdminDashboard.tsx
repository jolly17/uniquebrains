import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ActivityFeed from "@/components/admin/ActivityFeed";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { fetchDashboardStats } from "@/services/adminService";

type Stats = Record<
  | "total_courses"
  | "total_instructors"
  | "total_students"
  | "total_enrollments"
  | "total_topics"
  | "total_care_resources"
  | "total_questions"
  | "total_reviews",
  number
>;

const CARDS: { key: keyof Stats; icon: string; label: string; to?: string }[] = [
  { key: "total_courses", icon: "📚", label: "Total Courses", to: "/admin/courses" },
  { key: "total_instructors", icon: "👨‍🏫", label: "Instructors", to: "/admin/instructors" },
  { key: "total_students", icon: "👥", label: "Students", to: "/admin/students" },
  { key: "total_enrollments", icon: "📝", label: "Enrollments", to: "/admin/enrollments" },
  { key: "total_topics", icon: "💬", label: "Community Topics", to: "/admin/topics" },
  { key: "total_questions", icon: "❓", label: "Community Questions" },
  { key: "total_care_resources", icon: "🏥", label: "Care Resources", to: "/admin/care-resources" },
  { key: "total_reviews", icon: "⭐", label: "Care Reviews" },
];

const ACTIONS = [
  { icon: "➕", label: "Create Course", to: "/teach/create-course" },
  { icon: "💬", label: "Add Topic", to: "/community/create-topic" },
  { icon: "📤", label: "Upload Resources", to: "/admin/care-resources" },
  { icon: "📈", label: "View Analytics", to: "/admin/analytics" },
  { icon: "📧", label: "Email Students", to: "/admin/enrollments" },
  { icon: "🗓️", label: "Manage Sessions", to: "/admin/sessions" },
];

const ROOT = "mx-auto max-w-[1400px]";
const PANEL =
  "rounded-xl border border-(--border-color) bg-white p-6 dark:border-[#374151] dark:bg-[#1f2937] [&>h2]:m-0 [&>h2]:text-[1.5rem] [&>h2]:text-(--text-primary)";
const BTN_REFRESH =
  "flex cursor-pointer items-center gap-1.5 rounded-lg border border-(--border-color) bg-white px-4 py-2 text-[0.875rem] font-medium whitespace-nowrap text-(--text-primary) transition-all duration-200 hover:border-[#4f46e5] hover:bg-[#f9fafb] hover:text-[#4f46e5]";
const STATE =
  "flex min-h-[400px] flex-col items-center justify-center gap-4 p-12 text-center text-(--text-secondary)";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStats((await fetchDashboardStats()) as Stats);
    } catch {
      setError("Failed to load dashboard statistics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (loading) {
    return (
      <div className={ROOT}>
        <p role="status" className="sr-only">
          Loading dashboard...
        </p>
        <div aria-hidden="true">
          <div className="mb-12 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-6 max-md:grid-cols-[1fr] max-md:gap-4">
            {CARDS.map((c) => (
              <Skeleton key={c.key} className="h-[104px] rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-[280px] rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={ROOT}>
        <div className={cn(STATE, "text-[#ef4444]")}>
          <p>{error}</p>
          <button type="button" className={cn(BTN_REFRESH, "mt-2")} onClick={load}>
            🔄 Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={ROOT}>
      <div className="mb-8 flex items-start justify-between gap-4 max-md:mb-6 max-md:flex-col">
        <div>
          <h1 className="m-0 mb-2 text-[2rem] text-(--text-primary) max-md:text-[1.5rem]">
            Admin Dashboard
          </h1>
          <p className="m-0 text-(--text-secondary)">Welcome to the UniqueBrains admin panel</p>
        </div>
        <button type="button" className={BTN_REFRESH} onClick={load} title="Refresh statistics">
          🔄 Refresh
        </button>
      </div>

      <div className="mb-12 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-6 max-md:grid-cols-[1fr] max-md:gap-4">
        {CARDS.map((c) => (
          <div
            key={c.key}
            onClick={c.to ? () => navigate(c.to!) : undefined}
            className={cn(
              "group relative flex items-center gap-4 rounded-xl border border-(--border-color) bg-white p-6 text-center shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all duration-200 hover:border-[#4f46e5] max-md:p-4 dark:border-[#374151] dark:bg-[#1f2937]",
              c.to
                ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)]"
                : "hover:shadow-[0_4px_6px_rgba(0,0,0,0.05)]",
            )}
          >
            <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-[rgba(79,70,229,0.1)] text-[2rem] max-md:size-12">
              {c.icon}
            </div>
            <div className="flex-1 text-center">
              <div className="mb-1 text-[2rem] font-bold text-[#4f46e5]">{stats?.[c.key] ?? 0}</div>
              <div className="mt-1 text-[0.9rem] font-medium tracking-[0.5px] text-[#5C7A99] lowercase max-md:text-[12px]">
                {c.label}
              </div>
            </div>
            {c.to && (
              <div className="text-[1.5rem] text-[#4f46e5] opacity-0 transition-opacity duration-200 group-hover:opacity-100 max-md:text-[1.25rem]">
                →
              </div>
            )}
          </div>
        ))}
      </div>

      <div className={cn(PANEL, "mb-8 [&>h2]:mb-5")}>
        <h2>Quick Actions</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-4 max-md:grid-cols-[1fr]">
          {/* the instructor dashboard's 48px icon-button size leaked onto these */}
          {ACTIONS.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => navigate(a.to)}
              className="flex size-12 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-(--border-color) bg-[#f9fafb] px-4 py-5 text-[1.5rem] text-black transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4f46e5] hover:bg-[#eef2ff] hover:shadow-[0_4px_12px_rgba(79,70,229,0.1)]"
            >
              <span className="text-[1.75rem]">{a.icon}</span>
              <span className="text-center text-[0.875rem] font-semibold text-(--text-primary)">
                {a.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className={cn(PANEL, "[&>h2]:mb-6")}>
        <h2>Recent Activity</h2>
        <ActivityFeed />
      </div>
    </div>
  );
}
