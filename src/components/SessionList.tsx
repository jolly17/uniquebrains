import { CalendarPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import InfoBanner from "@/components/InfoBanner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { downloadIcs, sessionsToIcs, type CalendarSession } from "@/lib/calendar";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

// a session stays joinable until it ends, not just until it starts
const endsAt = (s: CalendarSession) =>
  new Date(s.session_date).getTime() + (s.duration_minutes ?? 60) * 60_000;

export function SessionList({
  sessions,
  courseTitle,
  joinLink,
}: {
  sessions: CalendarSession[];
  courseTitle: string;
  joinLink?: string | null;
}) {
  const [now] = useState(() => Date.now());
  if (!sessions.length) {
    return (
      <InfoBanner icon>Your upcoming class sessions will appear here. Check back soon!</InfoBanner>
    );
  }

  const sorted = [...sessions].sort((a, b) => a.session_date.localeCompare(b.session_date));
  const done = sorted.filter((s) => endsAt(s) < now).length;
  const percent = Math.round((done / sorted.length) * 100);
  const upcoming = sorted.filter((s) => endsAt(s) >= now);

  const addToCalendar = () => {
    try {
      downloadIcs("sessions.ics", sessionsToIcs(upcoming, courseTitle, joinLink));
    } catch {
      toast.error("Couldn't make the calendar file");
    }
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Card variant="panel" className="flex flex-col gap-2 p-5">
        <div className="flex justify-between font-bold">
          <span>Course progress</span>
          <span>{percent}%</span>
        </div>
        <Progress value={percent} className="h-2.5 bg-muted" />
        <p className="text-base text-muted-foreground">
          {done} of {sorted.length} sessions completed
        </p>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-2xl font-bold">All sessions</h3>
        {!!upcoming.length && (
          <Button variant="text" className="gap-1.5 text-base" onClick={addToCalendar}>
            <CalendarPlus aria-hidden className="size-4" />
            Add to calendar
          </Button>
        )}
      </div>
      <Card variant="panel" asChild className="divide-y divide-border py-1">
        <ul>
          {sorted.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <span className="flex flex-col">
                <strong className="text-lg break-words">{s.title || "Session"}</strong>
                <span className="text-base text-muted-foreground">
                  {new Date(s.session_date).toLocaleString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                  {!!s.duration_minutes && `, ${s.duration_minutes} min`}
                </span>
              </span>
              {endsAt(s) < now ? (
                <span className="text-base text-muted-foreground">Completed</span>
              ) : (
                joinLink && (
                  <a
                    href={joinLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(TEXT_LINK, TAP)}
                  >
                    Join session
                  </a>
                )
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
