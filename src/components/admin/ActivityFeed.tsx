import { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  CircleCheck,
  CircleHelp,
  ClipboardList,
  MessageSquareText,
  Pencil,
  Star,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { fetchRecentActivities } from "@/services/adminService";

type Activity = {
  id: string;
  type: string;
  description: string;
  user_name: string;
  timestamp: string;
};

const ICONS: Record<string, LucideIcon> = {
  course_created: BookOpen,
  enrollment: ClipboardList,
  session_scheduled: CalendarDays,
  user_registered: UserPlus,
  course_updated: Pencil,
  session_completed: CircleCheck,
  question_posted: CircleHelp,
  answer_posted: MessageSquareText,
  review_submitted: Star,
};

function ago(ts: string) {
  const d = new Date(ts);
  const now = new Date();
  const mins = Math.floor((+now - +d) / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  const s = (n: number) => (n > 1 ? "s" : "");
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} minute${s(mins)} ago`;
  if (hours < 24) return `${hours} hour${s(hours)} ago`;
  if (days < 7) return `${days} day${s(days)} ago`;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

// recent platform events, refreshed every 30s
export default function ActivityFeed() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        setActivities(await fetchRecentActivities());
      } catch {
        setError("Failed to load recent activities");
      } finally {
        setLoading(false);
      }
    };
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="min-h-[200px] overflow-hidden rounded-xl border border-border bg-background">
      {loading ? (
        <div className="flex flex-col gap-4 p-4">
          <p role="status" className="sr-only">
            Loading activities...
          </p>
          <div aria-hidden="true" className="flex flex-col gap-4">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div role="alert" className="p-6 text-center text-sm text-destructive">
          {error}
        </div>
      ) : activities.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-muted-foreground">
          <MessageSquareText aria-hidden="true" className="size-8 opacity-50" />
          <p className="text-sm">No recent activity</p>
        </div>
      ) : (
        <div className="max-h-[500px] [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent] divide-y divide-border overflow-y-auto max-md:max-h-[400px]">
          {activities.map((a) => {
            const Icon = ICONS[a.type] ?? MessageSquareText;
            return (
              <div
                key={a.id}
                className="flex items-center gap-3 p-4 transition-colors hover:bg-muted max-md:p-3"
              >
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground max-md:size-9">
                  <Icon aria-hidden="true" className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 text-sm leading-relaxed break-words text-foreground">
                    {a.description}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{a.user_name}</span>
                    <span>{ago(a.timestamp)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
