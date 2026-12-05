import { Loader2, Trash2, Video, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { BTN_LIP, SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";

// bits shared by the learner and teacher dashboards

export function DashboardHeader({
  title,
  summary,
  actions,
}: {
  title: string;
  summary: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="mt-8 mb-10 flex flex-wrap items-start justify-between gap-6 max-md:flex-col">
      <div className="flex flex-col gap-2">
        <h1 className="text-[2rem] text-(--ink)">{title}</h1>
        {summary}
      </div>
      {actions}
    </div>
  );
}

export function StatGrid({
  stats,
  className,
}: {
  stats: [number | string, string][];
  big?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-10 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-6 max-md:grid-cols-1",
        className,
      )}
    >
      {stats.map(([value, label]) => (
        <div key={label} className={cn(SHEET, "flex flex-col gap-1 p-6")}>
          <div className="text-[2.25rem] leading-none font-extrabold text-(--sec)">{value}</div>
          <div className="text-base font-semibold text-(--muted-ink)">{label}</div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSection({ children }: { children: ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-6 text-2xl text-(--ink)">My Courses</h2>
      {children}
    </section>
  );
}

export function DashboardEmpty({ text, to, label }: { text: string; to?: string; label?: string }) {
  return (
    <Empty className="rounded-2xl border-[1.5px] border-dashed border-(--line)">
      <EmptyHeader>
        <EmptyTitle>Nothing here yet</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
      {to && (
        <Button asChild size="lg" className={BTN_LIP.default}>
          <Link to={to}>{label}</Link>
        </Button>
      )}
    </Empty>
  );
}

export const COURSE_ROW = `${SHEET} flex items-center justify-between gap-8 p-6 max-md:flex-col max-md:items-stretch`;

export const META = "text-base text-(--muted-ink)";

export function CourseRowTitle({ id, title }: { id: string; title: string }) {
  return (
    <h3 className="mb-2 text-2xl text-(--ink)">
      <Link to={`/courses/${id}`} className="text-(--ink) no-underline hover:text-(--sec)">
        {title}
      </Link>
    </h3>
  );
}

const ICON_LIP = cn(BTN_LIP.outline, "size-11 p-0");

function IconTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

// main button on top, then chat / meeting / remove icons
export function CourseRowActions({
  primary,
  chatTo,
  meetingLink,
  sessionsTo,
  remove,
}: {
  primary: { to: string; label: string };
  chatTo: string;
  meetingLink?: string | null;
  sessionsTo: string;
  remove: { title: string; busy: boolean; onClick: () => void };
}) {
  return (
    <TooltipProvider>
      <div className="flex shrink-0 flex-col gap-3">
        <Button asChild size="lg" className={BTN_LIP.default}>
          <Link to={primary.to}>{primary.label}</Link>
        </Button>
        <div className="flex justify-center gap-2">
          <IconTip label="Chat">
            <Button asChild variant="outline" size="icon" aria-label="Chat" className={ICON_LIP}>
              <Link to={chatTo}>
                <MessageCircle />
              </Link>
            </Button>
          </IconTip>
          <IconTip label="Join Meeting">
            <Button
              asChild
              variant="outline"
              size="icon"
              aria-label="Join Meeting"
              className={ICON_LIP}
            >
              {meetingLink ? (
                <a href={meetingLink} target="_blank" rel="noopener noreferrer">
                  <Video />
                </a>
              ) : (
                <Link to={sessionsTo}>
                  <Video />
                </Link>
              )}
            </Button>
          </IconTip>
          <IconTip label={remove.title}>
            <Button
              variant="outline"
              size="icon"
              aria-label={remove.title}
              onClick={remove.onClick}
              disabled={remove.busy}
              className={cn(ICON_LIP, "text-(--danger) hover:text-(--danger)")}
            >
              {remove.busy ? <Loader2 className="animate-spin" /> : <Trash2 />}
            </Button>
          </IconTip>
        </div>
      </div>
    </TooltipProvider>
  );
}
