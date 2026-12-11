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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_CARD, PageHeader } from "@/components/admin/AdminUI";
import { StatusBadge } from "@/components/common/StatusBadge";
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
  ["7d", "7 days"],
  ["30d", "30 days"],
  ["90d", "90 days"],
  ["1y", "1 year"],
  ["all", "All time"],
] as const;

const METRICS = [
  { title: "User signups", fetch: fetchUserSignups, color: "var(--primary)", bar: false },
  { title: "Courses created", fetch: fetchCoursesCreated, color: "var(--chart-2)", bar: true },
  { title: "Enrollments over time", fetch: fetchEnrollmentsOverTime, color: "var(--chart-3)", bar: false },
  { title: "Active students", fetch: fetchActiveStudents, color: "var(--chart-4)", bar: false },
  { title: "Care resources added", fetch: fetchCareResourcesOverTime, color: "var(--chart-5)", bar: true },
  { title: "Community questions", fetch: fetchCommunityQuestions, color: "var(--primary)", bar: true },
  { title: "Community answers", fetch: fetchCommunityAnswers, color: "var(--chart-2)", bar: true },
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
    <div className="rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-md">
      <p className="m-0 mb-1 font-semibold">{label}</p>
      <p className="m-0 text-muted-foreground">{`Value: ${payload[0].value}`}</p>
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
    <div className={cn(ADMIN_CARD, "min-w-0 p-4 sm:p-6")}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {data.length > 0 && (
          <StatusBadge tone={pct >= 0 ? "good" : "bad"}>
            {`${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`}
          </StatusBadge>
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
        <div className="flex h-60 items-center justify-center rounded-xl bg-muted p-6 text-center text-muted-foreground">
          <p>No data available for this time range</p>
        </div>
      )}
    </div>
  );
}

const STATE =
  "flex min-h-96 flex-col items-center justify-center gap-4 p-12 text-center text-muted-foreground";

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

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader title="Analytics dashboard" subtitle="Growth across courses, community and care">
        {!loading && !error && (
          <Tabs value={range} onValueChange={(v) => setRange(v as typeof range)}>
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <TabsList>
                {RANGES.map(([value, label]) => (
                  <TabsTrigger key={value} value={value} className="px-3">
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>
        )}
      </PageHeader>

      {loading ? (
        <>
          <p role="status" className="sr-only">
            Loading analytics data...
          </p>
          <div
            aria-hidden="true"
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            {METRICS.map((m) => (
              <Skeleton key={m.title} className="h-72 rounded-xl" />
            ))}
          </div>
        </>
      ) : error ? (
        <div className={cn(STATE, "text-destructive")}>
          <p className="text-[1.125rem]">{error}</p>
          <Button type="button" onClick={load}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
