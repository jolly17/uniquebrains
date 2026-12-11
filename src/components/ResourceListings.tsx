import type { IconifyIcon } from "@iconify/react";
import { useState } from "react";

import ResourceCard, { type Resource } from "@/components/ResourceCard";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD, TEXT_LINK } from "@/lib/styles";

type Props = {
  resources: Resource[];
  loading?: boolean;
  icon?: IconifyIcon;
  onResourceClick?: (id: string) => void;
  searchQuery?: string;
  selectedTags?: string[];
  selectedConditions?: string[];
  hoveredResourceId?: string | null;
  onResourceHover?: ((id: string | null) => void) | null;
  onClearFilters?: () => void;
};

const SORTS = {
  name: "Name",
  rating: "Rating",
  distance: "Distance",
};
type SortBy = keyof typeof SORTS;

export default function ResourceListings({
  resources,
  loading = false,
  icon,
  onResourceClick,
  searchQuery = "",
  selectedTags = [],
  selectedConditions = [],
  hoveredResourceId = null,
  onResourceHover = null,
  onClearFilters,
}: Props) {
  const [sortBy, setSortBy] = useState<SortBy>("name");

  const query = searchQuery.toLowerCase();
  const filtered = resources.filter((r) => {
    if (selectedTags.length && !selectedTags.some((t) => r.tags?.includes(t))) return false;
    if (selectedConditions.length && !selectedConditions.some((c) => r.condition?.includes(c)))
      return false;
    if (!query) return true;
    return (
      r.name.toLowerCase().includes(query) ||
      r.description?.toLowerCase().includes(query) ||
      r.tags?.some((t) => t.toLowerCase().includes(query))
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
    if (sortBy === "distance") return (a.distance || 0) - (b.distance || 0);
    return a.name.localeCompare(b.name);
  });

  const filtering = !!searchQuery || selectedTags.length > 0 || selectedConditions.length > 0;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-base text-muted-foreground">
          {loading ? "Loading..." : `${sorted.length} resource${sorted.length === 1 ? "" : "s"}`}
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
        <Empty role="status" className={CARD}>
          <EmptyHeader>
            <EmptyTitle className="text-xl">No resources found</EmptyTitle>
            <EmptyDescription className="text-base">
              {filtering
                ? "Try another tag or condition, or clear the filters."
                : "No resources available for this milestone yet."}
            </EmptyDescription>
          </EmptyHeader>
          {filtering && (
            <Button type="button" onClick={onClearFilters} variant="link" className={TEXT_LINK}>
              Clear filters
            </Button>
          )}
        </Empty>
      )}

      {!loading && sorted.length > 0 && (
        <ul className="flex flex-col gap-5">
          {sorted.map((r) => (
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
    </div>
  );
}
