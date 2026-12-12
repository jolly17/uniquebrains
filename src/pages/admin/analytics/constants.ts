import type { SeriesKey } from "@/apis/admin";

export const RANGES = [
  ["7d", "7 days"],
  ["30d", "30 days"],
  ["90d", "90 days"],
  ["1y", "1 year"],
  ["all", "All time"],
] as const;

export const METRICS: { key: SeriesKey; title: string; color: string; bar: boolean }[] = [
  { key: "signups", title: "User signups", color: "var(--primary)", bar: false },
  { key: "courses", title: "Courses created", color: "var(--chart-2)", bar: true },
  { key: "enrollments", title: "Enrollments over time", color: "var(--chart-3)", bar: false },
  { key: "activeStudents", title: "Active students", color: "var(--chart-4)", bar: false },
  { key: "care", title: "Care resources added", color: "var(--chart-5)", bar: true },
  { key: "questions", title: "Community questions", color: "var(--primary)", bar: true },
  { key: "answers", title: "Community answers", color: "var(--chart-2)", bar: true },
];
