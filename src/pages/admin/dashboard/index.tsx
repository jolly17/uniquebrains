import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";

import { useDashboardStats } from "@/apis/admin";
import ActivityFeed from "@/components/admin/ActivityFeed";
import { PageHeader } from "@/components/admin/AdminUI";
import { StatCard } from "@/components/common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { ACTIONS, CARDS } from "./constants";

export default function AdminDashboard() {
  const { data: stats, isFetching: loading, isError, refetch } = useDashboardStats();
  const error = isError ? "Failed to load dashboard statistics" : "";

  return (
    <div className="mx-auto w-full max-w-page space-y-8">
      <PageHeader title="Admin dashboard" subtitle="A quick overview of your platform">
        <Button type="button" variant="outline" onClick={() => refetch()} disabled={loading}>
          <RefreshCw aria-hidden="true" className={cn(loading && "animate-spin")} />
          Refresh
        </Button>
      </PageHeader>

      {loading ? (
        <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CARDS.map((card) => (
            <Skeleton key={card.key} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Card role="alert" className="items-center gap-4 p-8 text-center">
          <p className="text-destructive">{error}</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </Card>
      ) : (
        <>
          <section
            aria-label="Platform statistics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {CARDS.map((item) => (
              <StatCard
                key={item.key}
                icon={item.icon}
                label={item.label}
                to={item.to}
                value={stats?.[item.key] ?? 0}
              />
            ))}
          </section>

          <Card className="gap-0 p-0">
            <CardHeader className="flex items-center border-b border-border px-6 py-4 [.border-b]:pb-4">
              <CardTitle className="text-xl font-bold">Quick actions</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
              {ACTIONS.map(({ icon: Icon, label, to }) => (
                <Button
                  key={label}
                  asChild
                  variant="outline"
                  className="h-auto min-h-12 justify-start gap-3 px-4 py-3 text-left"
                >
                  <Link to={to}>
                    <Icon aria-hidden="true" className="size-5" />
                    {label}
                  </Link>
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card className="gap-0 p-0">
            <CardHeader className="flex items-center border-b border-border px-6 py-4 [.border-b]:pb-4">
              <CardTitle className="text-xl font-bold">Recent activity</CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              <ActivityFeed />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
