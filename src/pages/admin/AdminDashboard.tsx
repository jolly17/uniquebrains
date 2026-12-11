import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CircleHelp,
  ClipboardList,
  GraduationCap,
  HeartPulse,
  Mail,
  MessageSquareText,
  Plus,
  RefreshCw,
  Star,
  Upload,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import ActivityFeed from "@/components/admin/ActivityFeed";
import { PageHeader } from "@/components/admin/AdminUI";
import { StatCard } from "@/components/common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

const CARDS: { key: keyof Stats; icon: LucideIcon; label: string; to?: string }[] = [
  { key: "total_courses", icon: BookOpen, label: "Total courses", to: "/admin/courses" },
  { key: "total_instructors", icon: GraduationCap, label: "Instructors", to: "/admin/instructors" },
  { key: "total_students", icon: UsersRound, label: "Students", to: "/admin/students" },
  { key: "total_enrollments", icon: ClipboardList, label: "Enrollments", to: "/admin/enrollments" },
  { key: "total_topics", icon: MessageSquareText, label: "Community topics", to: "/admin/topics" },
  { key: "total_questions", icon: CircleHelp, label: "Community questions" },
  {
    key: "total_care_resources",
    icon: HeartPulse,
    label: "Care resources",
    to: "/admin/care-resources",
  },
  { key: "total_reviews", icon: Star, label: "Care reviews" },
];

const ACTIONS: { icon: LucideIcon; label: string; to: string }[] = [
  { icon: Plus, label: "Create course", to: "/teach/create-course" },
  { icon: MessageSquareText, label: "Add topic", to: "/community/create-topic" },
  { icon: Upload, label: "Upload resources", to: "/admin/care-resources" },
  { icon: BarChart3, label: "View analytics", to: "/admin/analytics" },
  { icon: Mail, label: "Email students", to: "/admin/enrollments" },
  { icon: CalendarDays, label: "Manage sessions", to: "/admin/sessions" },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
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

  return (
    <div className="mx-auto w-full max-w-page space-y-8">
      <PageHeader title="Admin dashboard" subtitle="A quick overview of your platform">
        <Button type="button" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw aria-hidden="true" className={cn(loading && "animate-spin")} />
          Refresh
        </Button>
      </PageHeader>

      {loading ? (
        <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CARDS.map((card) => (
            <Skeleton key={card.key} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Card role="alert" className="items-center gap-4 p-8 text-center">
          <p className="text-destructive">{error}</p>
          <Button type="button" variant="outline" onClick={load}>
            Try again
          </Button>
        </Card>
      ) : (
        <>
          <section
            aria-label="Platform statistics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {CARDS.map((item) => (
              <StatCard
                key={item.key}
                icon={item.icon}
                label={item.label}
                to={item.to}
                value={stats?.[item.key] ?? 0}
              />
            ))}
          </section>

          <Card className="gap-0 p-0">
            <CardHeader className="flex items-center border-b border-border px-6 py-4 [.border-b]:pb-4">
              <CardTitle className="text-xl font-bold">Quick actions</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
              {ACTIONS.map(({ icon: Icon, label, to }) => (
                <Button
                  key={label}
                  asChild
                  variant="outline"
                  className="h-auto min-h-12 justify-start gap-3 px-4 py-3 text-left"
                >
                  <Link to={to}>
                    <Icon aria-hidden="true" className="size-5" />
                    {label}
                  </Link>
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card className="gap-0 p-0">
            <CardHeader className="flex items-center border-b border-border px-6 py-4 [.border-b]:pb-4">
              <CardTitle className="text-xl font-bold">Recent activity</CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              <ActivityFeed />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
