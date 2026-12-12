import { useState } from "react";

import { useAnalytics } from "@/apis/admin";
import { PageHeader } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import { MetricCard } from "./components/metric-card";
import { METRICS, RANGES } from "./constants";

const STATE =
  "flex min-h-96 flex-col items-center justify-center gap-4 p-12 text-center text-muted-foreground";

export default function AdminAnalytics() {
  const [range, setRange] = useState<(typeof RANGES)[number][0]>("30d");
  const { data: series, isFetching: loading, isError, refetch } = useAnalytics(range);
  const error = isError ? "Failed to load analytics data. Please try again." : null;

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
          <div aria-hidden="true" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {METRICS.map((m) => (
              <Skeleton key={m.title} className="h-72 rounded-xl" />
            ))}
          </div>
        </>
      ) : error ? (
        <div className={cn(STATE, "text-destructive")}>
          <p className="text-[1.125rem]">{error}</p>
          <Button type="button" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {METRICS.map((m) => (
            <MetricCard
              key={m.title}
              title={m.title}
              data={series?.[m.key] ?? []}
              color={m.color}
              bar={m.bar}
            />
          ))}
        </div>
      )}
    </div>
  );
}
