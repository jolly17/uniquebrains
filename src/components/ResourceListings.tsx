import Fuse from "fuse.js";
import { useMemo, useState } from "react";

import ResourceCard, { type Resource } from "@/components/ResourceCard";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { BTN_LIP, CHIP } from "@/lib/styles";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Props = {
  resources: Resource[];
  loading?: boolean;
  onResourceClick?: (id: string) => void;
  searchQuery?: string;
  selectedTags?: string[];
  selectedConditions?: string[];
  hoveredResourceId?: string | null;
  onResourceHover?: ((id: string | null) => void) | null;
  onClearFilters?: () => void;
};

type SortBy = "name" | "rating" | "distance";

const GRID = "grid grid-cols-1 gap-4";

export default function ResourceListings({
  resources,
  loading = false,
  onResourceClick,
  searchQuery = "",
  selectedTags = [],
  selectedConditions = [],
  hoveredResourceId = null,
  onResourceHover = null,
  onClearFilters,
}: Props) {
  const [sortBy, setSortBy] = useState<SortBy>("name");

  const fuse = useMemo(
    () =>
      new Fuse(resources, {
        keys: [
          { name: "name", weight: 3 },
          { name: "tags", weight: 2 },
          { name: "description", weight: 1 },
        ],
        threshold: 0.35,
        ignoreLocation: true,
      }),
    [resources],
  );

  const matched = searchQuery.trim()
    ? fuse.search(searchQuery.trim()).map((r) => r.item)
    : resources;
  const filtered = matched.filter((r) => {
    if (selectedTags.length && !selectedTags.some((t) => r.tags?.includes(t))) return false;
    if (selectedConditions.length && !selectedConditions.some((c) => r.condition?.includes(c)))
      return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
    if (sortBy === "distance") return (a.distance || 0) - (b.distance || 0);
    return a.name.localeCompare(b.name);
  });

  const filtering = !!searchQuery || selectedTags.length > 0 || selectedConditions.length > 0;

  return (
    <div className="mx-auto grid max-w-full">
      <main>
        <div role="group" aria-label="Sort resources" className="mb-6 flex items-center gap-3">
          <span className="font-bold text-(--muted-ink)">Sort by:</span>
          <ToggleGroup
            type="single"
            spacing={2}
            value={sortBy}
            aria-label="Sort resources by"
            className="gap-2 pb-1"
            onValueChange={(v) => v && setSortBy(v as SortBy)}
          >
            {(["name", "rating", "distance"] as const).map((v) => (
              <ToggleGroupItem key={v} value={v} className={`${CHIP} capitalize`}>
                {v}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {loading && (
          <div role="status" aria-live="polite" className={GRID}>
            <span className="sr-only">Loading...</span>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[120px] rounded-[0.875rem]" />
            ))}
          </div>
        )}

        {!loading && sorted.length === 0 && (
          <Empty role="status">
            <EmptyHeader>
              <EmptyTitle>No resources found</EmptyTitle>
              <EmptyDescription>
                {filtering
                  ? "Try adjusting your filters or search query."
                  : "No resources available for this milestone yet."}
              </EmptyDescription>
            </EmptyHeader>
            {filtering && (
              <EmptyContent>
                <Button className={BTN_LIP.default} onClick={onClearFilters}>
                  Clear Filters
                </Button>
              </EmptyContent>
            )}
          </Empty>
        )}

        {!loading && sorted.length > 0 && (
          <div role="list" className={GRID}>
            {sorted.map((r) => (
              <div key={r.id} role="listitem" className="h-full">
                <ResourceCard
                  resource={r}
                  onClick={onResourceClick}
                  isHovered={hoveredResourceId === r.id}
                  onHover={() => onResourceHover?.(r.id)}
                  onHoverEnd={() => onResourceHover?.(null)}
                />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
