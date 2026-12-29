import { supabase } from "@/lib/supabase";
import { allRows } from "@/services/shared";

type Point = { date: string; value: number };

function getStartDate(range: string) {
  const d = new Date();
  if (range === "all") return null;
  if (range === "1y") d.setFullYear(d.getFullYear() - 1);
  else d.setDate(d.getDate() - ({ "7d": 7, "90d": 90 }[range] ?? 30));
  return d;
}

const day = (d: Date) => d.toISOString().split("T")[0];

function countBy(rows: { created_at: string }[], key: (d: Date) => string): Point[] {
  const counts: Record<string, number> = {};
  for (const r of rows) {
    const k = key(new Date(r.created_at));
    counts[k] = (counts[k] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => +new Date(a.date) - +new Date(b.date));
}

const aggregateByDay = (rows: { created_at: string }[]) => countBy(rows, day);

// buckets by the monday of each week
const aggregateByWeek = (rows: { created_at: string }[]) =>
  countBy(rows, (d) => {
    const dow = d.getDay();
    d.setDate(d.getDate() - dow + (dow === 0 ? -6 : 1));
    return day(d);
  });

export function calculatePercentageChange(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

// rows created per day (or per week for long ranges)
async function timeline(
  range: string,
  table: string,
  what: string,
  select = "id, created_at",
  activeOnly = false,
) {
  let query = supabase
    .from(table)
    .select(select)
    .order("created_at", { ascending: true })
    .order("id");
  if (activeOnly) query = query.eq("status", "active");
  const start = getStartDate(range);
  if (start) query = query.gte("created_at", start.toISOString());

  const { data, error } = await allRows(query);
  if (error) {
    console.error(`Error fetching ${what}:`, error);
    throw new Error(`Failed to fetch ${what}: ${error.message}`);
  }
  const rows = (data || []) as unknown as { created_at: string }[];
  return range === "1y" || range === "all" ? aggregateByWeek(rows) : aggregateByDay(rows);
}

export const fetchUserSignups = (range: string) => timeline(range, "profiles", "user signups");
export const fetchCoursesCreated = (range: string) => timeline(range, "courses", "courses created");
export const fetchActiveStudents = (range: string) =>
  timeline(range, "enrollments", "active students", "student_id, created_at", true);
export const fetchCommunityQuestions = (range: string) =>
  timeline(range, "questions", "community questions");
export const fetchEnrollmentsOverTime = (range: string) =>
  timeline(range, "enrollments", "enrollments");
export const fetchCareResourcesOverTime = (range: string) =>
  timeline(range, "care_resources", "care resources");
export const fetchCommunityAnswers = (range: string) =>
  timeline(range, "answers", "community answers");
