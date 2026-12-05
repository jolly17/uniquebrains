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

import { Button } from "@/components/ui/button";
import { BTN_LIP, SHEET } from "@/lib/styles";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
  { title: "User Signups", fetch: fetchUserSignups, color: "#1f6fb5", bar: false },
  { title: "Courses Created", fetch: fetchCoursesCreated, color: "#10b981", bar: true },
  { title: "Enrollments Over Time", fetch: fetchEnrollmentsOverTime, color: "#0ea5e9", bar: false },
  { title: "Active Students", fetch: fetchActiveStudents, color: "#f59e0b", bar: false },
  { title: "Care Resources Added", fetch: fetchCareResourcesOverTime, color: "#ef4444", bar: true },
  { title: "Community Questions", fetch: fetchCommunityQuestions, color: "#5b6b7a", bar: true },
  { title: "Community Answers", fetch: fetchCommunityAnswers, color: "#4b9fe1", bar: true },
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
    <div className={cn(SHEET, "p-3")}>
      <p className="m-0 mb-1 font-semibold text-(--ink)">{label}</p>
      <p className="m-0 text-(--muted-ink)">{`Value: ${payload[0].value}`}</p>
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
    <div className={cn(SHEET, "p-5 max-md:p-4")}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="m-0 text-[1.125rem]">{title}</h3>
        {data.length > 0 && (
          <span
            className={cn(
              "rounded-md px-3 py-1 text-[0.875rem] font-semibold",
              pct >= 0
                ? "bg-(--color-success-light) text-(--ink)"
                : "bg-(--color-danger-light) text-(--danger)",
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
        <div className="flex h-24 items-center justify-center text-center text-(--muted-ink)">
          <p>No data available for this time range</p>
        </div>
      )}
    </div>
  );
}

const STATE =
  "flex min-h-[400px] flex-col items-center justify-center gap-4 p-12 text-center text-(--muted-ink)";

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

  const title = <h1 className="m-0 text-[1.75rem] max-md:text-[1.5rem]">Analytics Dashboard</h1>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        {title}
        {!loading && !error && (
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={range}
            onValueChange={(v) => v && setRange(v as typeof range)}
            className="max-md:w-full max-md:overflow-x-auto"
          >
            {RANGES.map(([value, label]) => (
              <ToggleGroupItem key={value} value={value}>
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(500px,100%),1fr))] gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-72 w-full rounded-xl" />
          ))}
          <p role="status" className="sr-only">
            Loading analytics data...
          </p>
        </div>
      ) : error ? (
        <div className={cn(STATE, "text-(--danger)")}>
          <p className="text-[1.125rem] text-(--danger)">{error}</p>
          <Button className={cn(BTN_LIP.default, BTN_LIP.sm)} size="sm" onClick={load}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(500px,100%),1fr))] gap-4">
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
