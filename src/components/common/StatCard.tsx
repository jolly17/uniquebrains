import { Link } from "react-router-dom";
import NumberFlow from "@number-flow/react";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "cn";

// big number with an icon, links through when `to` is set
export function StatCard({
  icon: Icon,
  label,
  value,
  to,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  to?: string;
  className?: string;
}) {
  const card = (
    <Card
      className={cn(
        "h-full flex-row items-center justify-between gap-4 p-4 transition-transform sm:p-5",
        to && "group-hover:-translate-y-0.5",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-4">
        <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
          <Icon aria-hidden="true" className="size-6" />
        </div>
        <div className="min-w-0">
          <div className="text-3xl font-bold tabular-nums">
            {typeof value === "number" ? <NumberFlow value={value} /> : value}
          </div>
          <div className="font-medium break-words text-muted-foreground">{label}</div>
        </div>
      </div>
      {to && <ArrowUpRight aria-hidden="true" className="size-5 shrink-0" />}
    </Card>
  );

  return to ? (
    <Link
      to={to}
      aria-label={`View ${label.toLowerCase()}`}
      className="group rounded-xl no-underline outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {card}
    </Link>
  ) : (
    card
  );
}
