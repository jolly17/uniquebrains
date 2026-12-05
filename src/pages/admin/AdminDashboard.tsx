import {
  BookOpenText,
  CalendarDots,
  Chalkboard,
  ChatCircleText,
  EnvelopeSimple,
  FirstAidKit,
  Plus,
  Question,
  Star,
  UploadSimple,
  Users,
  ChartLineUp,
  NotePencil,
  type Icon,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ActivityFeed from "@/components/admin/ActivityFeed";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BTN_LIP, PRESS, SHEET } from "@/lib/styles";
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

const CARDS: { key: keyof Stats; icon: Icon; label: string; to?: string }[] = [
  { key: "total_courses", icon: BookOpenText, label: "Total Courses", to: "/admin/courses" },
  { key: "total_instructors", icon: Chalkboard, label: "Instructors", to: "/admin/instructors" },
  { key: "total_students", icon: Users, label: "Students", to: "/admin/students" },
  { key: "total_enrollments", icon: NotePencil, label: "Enrollments", to: "/admin/enrollments" },
  { key: "total_topics", icon: ChatCircleText, label: "Community Topics", to: "/admin/topics" },
  { key: "total_questions", icon: Question, label: "Community Questions" },
  {
    key: "total_care_resources",
    icon: FirstAidKit,
    label: "Care Resources",
    to: "/admin/care-resources",
  },
  { key: "total_reviews", icon: Star, label: "Care Reviews" },
];

const ACTIONS: { icon: Icon; label: string; to: string }[] = [
  { icon: Plus, label: "Create Course", to: "/teach/create-course" },
  { icon: ChatCircleText, label: "Add Topic", to: "/community/create-topic" },
  { icon: UploadSimple, label: "Upload Resources", to: "/admin/care-resources" },
  { icon: ChartLineUp, label: "View Analytics", to: "/admin/analytics" },
  { icon: EnvelopeSimple, label: "Email Students", to: "/admin/enrollments" },
  { icon: CalendarDots, label: "Manage Sessions", to: "/admin/sessions" },
];

const ROOT = "";
const PANEL = `${SHEET} p-5 [&>h2]:m-0 [&>h2]:mb-4 [&>h2]:text-[1.25rem]`;
const STATE =
  "flex min-h-[400px] flex-col items-center justify-center gap-4 p-12 text-(--muted-ink)";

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
        <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
        <p role="status" className="sr-only">
          Loading dashboard...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={ROOT}>
        <div className={cn(STATE, "text-(--danger)")}>
          <p>{error}</p>
          <Button
            className={cn(BTN_LIP.outline, BTN_LIP.sm)}
            variant="outline"
            size="sm"
            onClick={load}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={ROOT}>
      <div className="mb-8 flex items-start justify-between gap-4 max-md:mb-6 max-md:flex-col">
        <div>
          <h1 className="m-0 mb-1 text-[1.75rem] max-md:text-[1.5rem]">Admin Dashboard</h1>
          <p className="m-0 text-(--muted-ink)">Welcome to the UniqueBrains admin panel</p>
        </div>
        <Button
          className={cn(BTN_LIP.outline, BTN_LIP.sm)}
          variant="outline"
          size="sm"
          onClick={load}
          title="Refresh statistics"
        >
          Refresh
        </Button>
      </div>

      <div className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4 max-md:grid-cols-[1fr]">
        {CARDS.map((c) => (
          <div
            key={c.key}
            onClick={c.to ? () => navigate(c.to!) : undefined}
            className={cn(
              "group relative flex items-center gap-4 p-5 text-left max-md:p-4",
              c.to ? PRESS : SHEET,
            )}
          >
            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-(--brand-tint) text-(--brand-ink) max-md:size-12">
              <c.icon weight="duotone" size={20} />
            </div>
            <div className="flex-1">
              <div className="mb-0.5 text-[1.75rem] font-bold text-(--brand-ink)">
                {stats?.[c.key] ?? 0}
              </div>
              <div className="text-[1rem] font-semibold text-(--muted-ink)">{c.label}</div>
            </div>
            {c.to && (
              <div className="text-[1.5rem] text-(--brand-ink) opacity-0 group-hover:opacity-100 max-md:text-[1.25rem]">
                →
              </div>
            )}
          </div>
        ))}
      </div>

      <div className={cn(PANEL, "mb-8")}>
        <h2>Quick Actions</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3 max-md:grid-cols-[1fr]">
          {ACTIONS.map((a) => (
            <Button
              key={a.label}
              variant="outline"
              onClick={() => navigate(a.to)}
              className={cn(BTN_LIP.outline, "h-auto flex-col gap-2 py-4")}
            >
              <a.icon weight="duotone" size={20} />
              <span className="text-[0.9375rem]">{a.label}</span>
            </Button>
          ))}
        </div>
      </div>

      <div className={PANEL}>
        <h2>Recent Activity</h2>
        <ActivityFeed />
      </div>
    </div>
  );
}
