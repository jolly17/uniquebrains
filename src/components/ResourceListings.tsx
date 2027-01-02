import type { IconifyIcon } from "@iconify/react";
import { useRef, useState } from "react";

import { Pager } from "@/components/common/Pager";
import ResourceCard, { type Resource } from "@/components/ResourceCard";
import { Button } from "@/components/ui/button";
import { cardVariants } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  resources: Resource[];
  loading?: boolean;
  // more rows are still on the way
  partial?: boolean;
  icon?: IconifyIcon;
  onResourceClick?: (id: string) => void;
  filtering?: boolean;
  hoveredResourceId?: string | null;
  onResourceHover?: ((id: string | null) => void) | null;
  onClearFilters?: () => void;
  page?: number;
  onPageChange?: (page: number) => void;
  pageHref?: (page: number) => string;
};

const PAGE_SIZE = 10;

const SORTS = {
  name: "Name",
  rating: "Rating",
  distance: "Distance",
};
type SortBy = keyof typeof SORTS;

export default function ResourceListings({
  resources,
  loading = false,
  partial = false,
  icon,
  onResourceClick,
  filtering = false,
  hoveredResourceId = null,
  onResourceHover = null,
  onClearFilters,
  page = 1,
  onPageChange,
  pageHref = (p) => `?page=${p}`,
}: Props) {
  const top = useRef<HTMLDivElement>(null);
  const [sortBy, setSortBy] = useState<SortBy>("name");

  const sorted = [...resources].sort((a, b) => {
    if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
    if (sortBy === "distance") return (a.distance || 0) - (b.distance || 0);
    return a.name.localeCompare(b.name);
  });

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  // the map can shrink the list under us
  const current = Math.min(page, pages);
  const shown = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const goTo = (p: number) => {
    onPageChange?.(p);
    top.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div ref={top} className="flex min-w-0 scroll-mt-[var(--site-header-clearance)] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-base text-muted-foreground">
          {loading || partial ? "Loading..." : `${sorted.length} resource${sorted.length === 1 ? "" : "s"}`}
        </p>
        <div className="flex items-center gap-3">
          <span id="sort-label" className="text-base font-bold">
            Sort by
          </span>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
            <SelectTrigger
              aria-labelledby="sort-label"
              className="h-auto w-32 border-2 border-edge bg-card py-2 text-base"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORTS).map(([value, label]) => (
                <SelectItem key={value} value={value} className="text-base">
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading && (
        <div aria-hidden="true" className="flex flex-col gap-5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      )}

      {!loading && sorted.length === 0 && (
        <Empty role="status" className={cardVariants({ variant: "panel" })}>
          <EmptyHeader>
            <EmptyTitle className="text-xl">No resources match these filters</EmptyTitle>
            <EmptyDescription className="text-base">
              {filtering
                ? "Try another tag or condition, or clear the filters."
                : "No resources available for this milestone yet."}
            </EmptyDescription>
          </EmptyHeader>
          {filtering && (
            <Button type="button" onClick={onClearFilters} variant="text">
              Clear filters
            </Button>
          )}
        </Empty>
      )}

      {!loading && sorted.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-5 p-0">
          {shown.map((r) => (
            <li key={r.id}>
              <ResourceCard
                resource={r}
                icon={icon}
                onClick={onResourceClick}
                isHovered={hoveredResourceId === r.id}
                onHover={() => onResourceHover?.(r.id)}
                onHoverEnd={() => onResourceHover?.(null)}
              />
            </li>
          ))}
        </ul>
      )}

      {!loading && !partial && pages > 1 && (
        <Pager page={current} pages={pages} pageHref={pageHref} onPageChange={goTo} />
      )}
    </div>
  );
}
