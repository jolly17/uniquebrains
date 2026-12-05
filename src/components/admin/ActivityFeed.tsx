import { useEffect, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { fetchRecentActivities } from "@/services/adminService";

type Activity = {
  id: string;
  type: string;
  description: string;
  user_name: string;
  timestamp: string;
};

const ICONS: Record<string, string> = {
  course_created: "📚",
  enrollment: "📝",
  session_scheduled: "📅",
  user_registered: "👤",
  course_updated: "✏️",
  session_completed: "✅",
  question_posted: "❓",
  answer_posted: "💬",
  review_submitted: "⭐",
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
    <div className="min-h-[200px] overflow-hidden rounded-lg border border-[#e5e7eb] bg-white dark:border-[#374151] dark:bg-[#1f2937]">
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
        <div className="p-6 text-center text-[14px] text-[#dc2626]">{error}</div>
      ) : activities.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-[#6b7280]">
          <span className="mb-3 text-[48px] opacity-50">📭</span>
          <p className="m-0 text-[14px]">No recent activity</p>
        </div>
      ) : (
        <div className="max-h-[500px] overflow-x-hidden overflow-y-auto rounded-xl bg-(--background-light) shadow-(--shadow) max-md:max-h-[400px] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-[#d1d5db] [&::-webkit-scrollbar-thumb:hover]:bg-[#9ca3af] [&::-webkit-scrollbar-track]:bg-[#f3f4f6]">
          {activities.map((a) => (
            <div
              key={a.id}
              className="flex cursor-pointer items-center gap-3 border-b border-[#f3f4f6] p-4 transition-colors duration-200 last:border-b-0 hover:bg-[#f9fafb] max-md:gap-2.5 max-md:p-3 dark:border-[#374151] dark:hover:bg-[#374151]"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f3f4f6] text-[24px] max-md:size-9 max-md:text-[20px] dark:bg-[#374151]">
                {ICONS[a.type] || "•"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 text-[14px] leading-[1.5] text-[light-dark(#1f2937,#f9fafb)] max-md:text-[13px]">
                  {a.description}
                </div>
                <div className="flex items-center gap-1.5 text-[12px] text-[#6b7280] max-md:text-[11px]">
                  <span className="font-medium text-[#4f46e5]">{a.user_name}</span>
                  <span className="text-[#d1d5db]">•</span>
                  <span className="mt-1 text-[0.875rem] text-[#9ca3af]">{ago(a.timestamp)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
