import type { ReactNode } from "react";
import { TAP } from "@/lib/styles";
import { LoaderCircle, MessageSquare, Video, X } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { PageHeader, PageTitle } from "@/components/page";
import { cn } from "@/lib/utils";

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
    <PageHeader className="sm:items-start">
      <div className="flex min-w-0 flex-col gap-2">
        <PageTitle>{title}</PageTitle>
        {summary}
      </div>
      {actions}
    </PageHeader>
  );
}

export function StatGrid({
  stats,
  big,
  className,
}: {
  stats: [number | string, string][];
  big?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3",
        className,
      )}
    >
      {stats.map(([value, label]) => (
        <Card key={label}>
          <CardContent className="flex min-w-0 items-center gap-4">
            <div className={cn("font-bold text-primary", big ? "text-4xl" : "text-3xl")}>
              {value}
            </div>
            <div className="min-w-0 font-medium break-words text-muted-foreground">{label}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function DashboardSection({ children }: { children: ReactNode }) {
  return (
    <div className="mb-12">
      <h2 className="mb-6 text-2xl font-bold">My courses</h2>
      {children}
    </div>
  );
}

export function DashboardEmpty({ text, to, label }: { text: string; to?: string; label?: string }) {
  return (
    <Empty className="border bg-card">
      <EmptyHeader>
        <EmptyDescription className="text-base">{text}</EmptyDescription>
      </EmptyHeader>
      {to && (
        <Button asChild>
          <Link to={to}>{label}</Link>
        </Button>
      )}
    </Empty>
  );
}

export function CourseRow({ children }: { children: ReactNode }) {
  return (
    <Card
      variant="panel"
      className="flex min-w-0 flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:gap-8 md:p-6"
    >
      {children}
    </Card>
  );
}

// labels show on phones, icon-only from md
const ACTION = "h-11 w-auto gap-2 px-3 md:size-10 md:px-0";

export const META = "text-sm text-muted-foreground";

export function CourseRowTitle({ id, title }: { id: string; title: string }) {
  return (
    <h3 className="mb-3 text-xl font-bold break-words md:text-2xl">
      <Link
        to={`/courses/${id}`}
        className={`font-semibold text-primary underline-offset-4 hover:underline ${TAP}`}
      >
        {title}
      </Link>
    </h3>
  );
}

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
    <div className="flex shrink-0 flex-col gap-3">
      <Button asChild className="min-h-10">
        <Link to={primary.to}>{primary.label}</Link>
      </Button>
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          asChild
          variant="outline"
          size="icon"
          className={ACTION}
          aria-label="Chat"
          title="Chat"
        >
          <Link to={chatTo}>
            <MessageSquare />
            <span className="md:sr-only">Chat</span>
          </Link>
        </Button>
        {meetingLink ? (
          <Button
            asChild
            variant="outline"
            size="icon"
            className={ACTION}
            aria-label="Join meeting"
            title="Join meeting"
          >
            <a href={meetingLink} target="_blank" rel="noopener noreferrer">
              <Video />
              <span className="md:sr-only">Join</span>
            </a>
          </Button>
        ) : (
          <Button
            asChild
            variant="outline"
            size="icon"
            className={ACTION}
            aria-label="Join meeting"
            title="Join meeting"
          >
            <Link to={sessionsTo}>
              <Video />
              <span className="md:sr-only">Join</span>
            </Link>
          </Button>
        )}
        <Button
          type="button"
          onClick={remove.onClick}
          title={remove.title}
          aria-label={remove.title}
          disabled={remove.busy}
          variant="destructive"
          size="icon"
          className={ACTION}
        >
          {remove.busy ? <LoaderCircle className="animate-spin" /> : <X />}
          <span className="md:sr-only">{remove.title}</span>
        </Button>
      </div>
    </div>
  );
}
