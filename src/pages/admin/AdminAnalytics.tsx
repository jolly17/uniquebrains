import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  calculatePercentageChange,
  fetchActiveStudents,
  fetchCareResourcesOverTime,
  fetchCommunityAnswers,
  fetchCommunityQuestions,
  fetchCoursesCreated,
  fetchEnrollmentsOverTime,
  fetchUserSignups,
} from "@/services/analyticsService";

type Point = { date: string; value: number };

const RANGES = [
  ["7d", "7 Days"],
  ["30d", "30 Days"],
  ["90d", "90 Days"],
  ["1y", "1 Year"],
  ["all", "All Time"],
] as const;

const METRICS = [
  { title: "User Signups", fetch: fetchUserSignups, color: "#4f46e5", bar: false },
  { title: "Courses Created", fetch: fetchCoursesCreated, color: "#10b981", bar: true },
  { title: "Enrollments Over Time", fetch: fetchEnrollmentsOverTime, color: "#0ea5e9", bar: false },
  { title: "Active Students", fetch: fetchActiveStudents, color: "#f59e0b", bar: false },
  { title: "Care Resources Added", fetch: fetchCareResourcesOverTime, color: "#ef4444", bar: true },
  { title: "Community Questions", fetch: fetchCommunityQuestions, color: "#8b5cf6", bar: true },
  { title: "Community Answers", fetch: fetchCommunityAnswers, color: "#ec4899", bar: true },
];

// second half of the range against the first
function change(data: Point[]): number {
  if (!data.length) return 0;
  const mid = Math.floor(data.length / 2);
  const sum = (d: Point[]) => d.reduce((s, p) => s + p.value, 0);
  return calculatePercentageChange(sum(data.slice(mid)), sum(data.slice(0, mid)));
}

function ChartTooltip({ active, payload, label }: Partial<TooltipContentProps<number, string>>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-[#e5e7eb] bg-white p-3 shadow-[0_4px_6px_rgba(0,0,0,0.1)] dark:bg-[#111827]">
      <p className="m-0 mb-1 font-semibold text-[light-dark(#1f2937,#f9fafb)]">{label}</p>
      <p className="m-0 text-[#6b7280]">{`Value: ${payload[0].value}`}</p>
    </div>
  );
}

function MetricCard({
  title,
  data,
  color,
  bar,
}: {
  title: string;
  data: Point[];
  color: string;
  bar: boolean;
}) {
  const pct = change(data);
  const Chart = bar ? BarChart : LineChart;
  return (
    <div className="rounded-xl bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.1)] max-md:p-4 dark:border-[#374151] dark:bg-[#1f2937]">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="m-0 text-[1.125rem] font-semibold text-[light-dark(#1f2937,#f9fafb)]">
          {title}
        </h3>
        {data.length > 0 && (
          <span
            className={cn(
              "rounded-md px-3 py-1 text-[0.875rem] font-semibold",
              pct >= 0 ? "bg-[#d1fae5] text-[#065f46]" : "bg-[#fee2e2] text-[#991b1b]",
            )}
          >
            {`${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`}
          </span>
        )}
      </div>

      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={250}>
          <Chart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip content={<ChartTooltip />} />
            {bar ? (
              <Bar dataKey="value" fill={color} />
            ) : (
              <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} />
            )}
          </Chart>
        </ResponsiveContainer>
      ) : (
        // italics and padding leaked in from the data table empty state
        <div className="flex h-[250px] items-center justify-center rounded-lg bg-[#f9fafb] p-12 text-center text-[#9ca3af] italic dark:bg-[#111827]">
          <p>No data available for this time range</p>
        </div>
      )}
    </div>
  );
}

const STATE =
  "flex min-h-[400px] flex-col items-center justify-center gap-4 p-12 text-center text-(--text-secondary)";

export default function AdminAnalytics() {
  const [range, setRange] = useState<(typeof RANGES)[number][0]>("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [series, setSeries] = useState<Point[][]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSeries((await Promise.all(METRICS.map((m) => m.fetch(range)))) as Point[][]);
    } catch {
      setError("Failed to load analytics data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const title = (
    <h1 className="m-0 text-[2rem] font-bold text-[light-dark(#1f2937,#f9fafb)]">
      Analytics Dashboard
    </h1>
  );

  return (
    <div className="mx-auto max-w-[1400px] p-8 max-md:p-4">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        {title}
        {!loading && !error && (
          <div className="flex gap-2 rounded-lg bg-[#f3f4f6] p-1 max-md:w-full max-md:overflow-x-auto dark:bg-[#374151]">
            {RANGES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setRange(value)}
                className={cn(
                  "cursor-pointer rounded-md border-none px-4 py-2 font-medium transition-all duration-200",
                  range === value
                    ? "bg-[#4f46e5] text-white"
                    : "bg-transparent text-[#6b7280] hover:bg-[#e5e7eb] hover:text-[#374151]",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <>
          <p role="status" className="sr-only">
            Loading analytics data...
          </p>
          <div
            aria-hidden="true"
            className="grid grid-cols-[repeat(auto-fit,minmax(500px,1fr))] gap-6 max-md:grid-cols-[1fr]"
          >
            {METRICS.map((m) => (
              <Skeleton key={m.title} className="h-72 rounded-xl" />
            ))}
          </div>
        </>
      ) : error ? (
        <div className={cn(STATE, "text-[#ef4444]")}>
          <p className="text-[1.125rem] text-[#dc2626]">{error}</p>
          <button
            type="button"
            onClick={load}
            className="cursor-pointer rounded-lg border-none bg-[#4f46e5] px-6 py-3 text-[1rem] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338ca] hover:shadow-[0_4px_12px_rgba(102,126,234,0.4)]"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(500px,1fr))] gap-6 max-md:grid-cols-[1fr]">
          {METRICS.map((m, i) => (
            <MetricCard
              key={m.title}
              title={m.title}
              data={series[i] ?? []}
              color={m.color}
              bar={m.bar}
            />
          ))}
        </div>
      )}
    </div>
  );
}
