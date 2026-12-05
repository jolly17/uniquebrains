import { useEffect, useState } from "react";

import {
  BookOpenText,
  Bell,
  CalendarDots,
  CheckCircle,
  ChatCircleText,
  NotePencil,
  Pencil,
  Question,
  Star,
  User,
  type Icon,
} from "@phosphor-icons/react";

import { Skeleton } from "@/components/ui/skeleton";
import { fetchRecentActivities } from "@/services/adminService";
import { SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Activity = {
  id: string;
  type: string;
  description: string;
  user_name: string;
  timestamp: string;
};

const ICONS: Record<string, Icon> = {
  course_created: BookOpenText,
  enrollment: NotePencil,
  session_scheduled: CalendarDots,
  user_registered: User,
  course_updated: Pencil,
  session_completed: CheckCircle,
  question_posted: Question,
  answer_posted: ChatCircleText,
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
    <div className={cn(SHEET, "overflow-hidden")}>
      {loading ? (
        <div className="flex flex-col gap-3 p-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
          <span role="status" className="sr-only">
            Loading activities...
          </span>
        </div>
      ) : error ? (
        <div className="p-6 text-center text-[1rem] text-(--danger)">{error}</div>
      ) : activities.length === 0 ? (
        <p className="m-0 p-6 text-center text-[1rem] text-(--muted-ink)">No recent activity</p>
      ) : (
        <div className="max-h-[500px] overflow-x-hidden overflow-y-auto max-md:max-h-[400px]">
          {activities.map((a) => {
            const Glyph = ICONS[a.type] || Bell;
            return (
              <div
                key={a.id}
                className="flex items-center gap-3 border-b border-(--line) p-4 last:border-b-0 hover:bg-(--surface-2) max-md:gap-2.5 max-md:p-3"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--sec-tint) text-(--sec) max-md:size-9">
                  <Glyph weight="duotone" size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 text-[1rem] leading-normal text-(--ink) max-md:text-[0.9375rem]">
                    {a.description}
                  </div>
                  <div className="flex items-center gap-1.5 text-[0.875rem] text-(--muted-ink)">
                    <span className="font-semibold text-(--brand-ink)">{a.user_name}</span>
                    <span className="text-(--ink)">•</span>
                    <span className="mt-1 text-(--muted-ink)">{ago(a.timestamp)}</span>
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
