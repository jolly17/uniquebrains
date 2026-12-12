import type { Tone } from "@/components/common/StatusBadge";

export const STATUSES = {
  active: "Student is actively enrolled",
  completed: "Student has completed the course",
  dropped: "Student has dropped the course",
  pending: "Enrollment is pending approval",
} as const;

export const TONE: Record<string, Tone> = {
  active: "good",
  completed: "good",
  dropped: "bad",
  pending: "neutral",
};

export const INFO =
  "rounded-xl border border-border bg-muted p-4 leading-relaxed break-words text-foreground";
