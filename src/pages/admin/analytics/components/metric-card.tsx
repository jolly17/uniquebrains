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

import type { Point } from "@/apis/admin";
import { ADMIN_CARD } from "@/components/admin/AdminUI";
import { StatusBadge } from "@/components/common/StatusBadge";
import { cn } from "@/lib/utils";
import { calculatePercentageChange } from "@/services/analyticsService";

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

export function MetricCard({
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
