import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { BTN_PRIMARY } from "@/lib/styles";
import { cn } from "@/lib/utils";

// bits shared by the learner and teacher dashboards. the old css for both loaded together, so they looked alike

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
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4 max-md:mb-6 max-md:flex-col">
      <div>
        <h1 className="mb-2 text-[2rem] font-bold text-(--text-primary)">{title}</h1>
        {summary}
      </div>
      {actions}
    </div>
  );
}

// the learner page had a scoped rule that made its numbers bigger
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
        "mb-12 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-6 max-md:grid-cols-1 max-md:gap-4",
        className,
      )}
    >
      {stats.map(([value, label]) => (
        <div
          key={label}
          className="relative flex items-center gap-4 rounded-xl border border-[#e5e7eb] bg-white p-6 text-center shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all duration-200 hover:border-[#4f46e5] hover:shadow-[0_4px_6px_rgba(0,0,0,0.05)] max-md:p-4 dark:border-[#374151] dark:bg-[#1f2937]"
        >
          <div
            className={cn(
              "font-bold text-[#4f46e5]",
              big ? "mb-2 text-[2.5rem] max-md:text-[2rem]" : "mb-1 text-[2rem]",
            )}
          >
            {value}
          </div>
          <div className="mt-1 text-[0.9rem] font-medium tracking-[0.5px] text-[#5C7A99] lowercase max-md:text-[0.75rem]">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSection({ children }: { children: ReactNode }) {
  return (
    <div className="mb-12">
      <h2 className="mb-6 text-[1.5rem] font-bold text-(--text-primary)">My Courses</h2>
      {children}
    </div>
  );
}

export function DashboardEmpty({ text, to, label }: { text: string; to?: string; label?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#e5e7eb] bg-white px-8 py-16 text-center text-[18px] leading-[1.6] text-[#6b7280] shadow-(--shadow) max-md:px-4 max-md:py-12 dark:border-[#374151] dark:bg-[#1f2937]">
      <p className="mb-6 text-[1rem] text-(--text-secondary)">{text}</p>
      {to && (
        <Link to={to} className={BTN_PRIMARY}>
          {label}
        </Link>
      )}
    </div>
  );
}

export const COURSE_ROW =
  "flex items-center justify-between gap-8 rounded-xl bg-white p-8 shadow-(--shadow) transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_16px_rgba(0,0,0,0.1)] dark:bg-[#1f2937] max-md:flex-col max-md:items-stretch";

export const META = "text-[0.875rem] text-(--text-secondary)";

export function CourseRowTitle({ id, title }: { id: string; title: string }) {
  return (
    <h3 className="mb-3 text-[1.5rem] font-bold text-(--text-primary)">
      <Link
        to={`/courses/${id}`}
        className="font-semibold text-[#7c3aed] no-underline transition-all duration-200 hover:text-[#6d28d9] hover:underline"
      >
        {title}
      </Link>
    </h3>
  );
}

const QUICK =
  "flex size-12 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] px-4 py-5 text-[1.5rem] no-underline transition-all duration-200 hover:scale-105 hover:border-(--primary-color) hover:bg-[#f3f4f6] dark:border-[#374151] dark:bg-[#1f2937] dark:text-[#e5e7eb] dark:hover:border-[#6366f1] dark:hover:bg-[#374151] max-md:min-h-11 max-md:flex-1";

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
    <div className="flex flex-col gap-3">
      <Link to={primary.to} className={BTN_PRIMARY}>
        {primary.label}
      </Link>
      <div className="flex justify-center gap-2">
        <Link to={chatTo} className={QUICK} title="Chat">
          💬
        </Link>
        {meetingLink ? (
          <a
            href={meetingLink}
            target="_blank"
            rel="noopener noreferrer"
            className={QUICK}
            title="Join Meeting"
          >
            📹
          </a>
        ) : (
          <Link to={sessionsTo} className={QUICK} title="Join Meeting">
            📹
          </Link>
        )}
        <button
          type="button"
          onClick={remove.onClick}
          title={remove.title}
          disabled={remove.busy}
          className={cn(
            QUICK,
            "text-[1.25rem] font-bold text-[#ef4444] hover:border-[#ef4444] hover:bg-[#fef2f2] hover:text-[#dc2626] disabled:transform-none disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          {remove.busy ? "⏳" : "✕"}
        </button>
      </div>
    </div>
  );
}
