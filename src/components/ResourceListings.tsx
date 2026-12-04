import { useState } from "react";

import ResourceCard, { type Resource } from "@/components/ResourceCard";

type Props = {
  resources: Resource[];
  loading?: boolean;
  milestoneInfo?: { icon?: string; title?: string; description?: string } | null;
  onResourceClick?: (id: string) => void;
  searchQuery?: string;
  selectedTags?: string[];
  selectedConditions?: string[];
  hoveredResourceId?: string | null;
  onResourceHover?: ((id: string | null) => void) | null;
  onClearFilters?: () => void;
};

type SortBy = "name" | "rating" | "distance";

const GRID =
  "grid grid-cols-2 gap-6 max-desk:grid-cols-1 max-lg:grid-cols-2 max-md:grid-cols-1 max-md:gap-4";

export default function ResourceListings({
  resources,
  loading = false,
  milestoneInfo = null,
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
    <div className="mx-auto grid max-w-full">
      <main className="rounded-xl dark:bg-[#1f2937]">
        {milestoneInfo && (
          <div className="mb-8">
            <h2 className="m-0 mb-2 flex items-center gap-2 text-[2rem] font-bold text-[color:light-dark(#1f2937,#f9fafb)] max-md:text-[1.35rem]!">
              <span aria-hidden="true">{milestoneInfo.icon}</span> {milestoneInfo.title}
            </h2>
            <p className="m-0 text-[1rem] leading-[1.5] text-[color:light-dark(#6b7280,#9ca3af)] max-xs:text-[0.9rem]">
              {milestoneInfo.description}
            </p>
          </div>
        )}

        <div
          role="group"
          aria-label="Sort resources"
          className="mb-6 flex items-center gap-3 border-b border-[color:light-dark(#e5e7eb,#374151)] pb-4"
        >
          <label htmlFor="sort-select" className="text-[0.9rem] font-medium text-[#6b7280]">
            Sort by:
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            aria-label="Sort resources by"
            className="cursor-pointer rounded-md border-2 border-[#e5e7eb] bg-white px-3 py-2 text-[0.9rem] transition-colors duration-200 hover:border-[#7c3aed] focus:border-[#7c3aed] focus:outline-none"
          >
            <option value="name">Name</option>
            <option value="rating">Rating</option>
            <option value="distance">Distance</option>
          </select>
        </div>

        {loading && (
          <div role="status" aria-live="polite" className={GRID}>
            <span className="sr-only">Loading...</span>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[200px] animate-shimmer rounded-xl bg-[linear-gradient(90deg,#f3f4f6_25%,#e5e7eb_50%,#f3f4f6_75%)] bg-size-[200%_100%]"
              />
            ))}
          </div>
        )}

        {!loading && sorted.length === 0 && (
          <div
            role="status"
            className="px-8 py-16 text-center text-[#6b7280] max-md:px-4 max-md:py-12"
          >
            <div aria-hidden="true" className="mb-4 text-[4rem] opacity-50 max-md:text-[3rem]">
              🔍
            </div>
            <h3 className="m-0 mb-2 text-[1.5rem] font-bold text-[color:light-dark(#374151,#e5e7eb)] max-md:text-[1.1rem]!">
              No resources found
            </h3>
            <p className="m-0 mb-6 text-[1rem]">
              {filtering
                ? "Try adjusting your filters or search query."
                : "No resources available for this milestone yet."}
            </p>
            {filtering && (
              <button
                onClick={onClearFilters}
                className="cursor-pointer rounded-lg bg-[#7c3aed] px-6 py-3 text-[0.95rem] font-medium text-white transition-colors duration-200 hover:bg-[#6d28d9] focus:outline-2 focus:outline-offset-2 focus:outline-[#7c3aed]"
              >
                Clear Filters
              </button>
            )}
          </div>
        )}

        {!loading && sorted.length > 0 && (
          <div role="list" className={GRID}>
            {sorted.map((r) => (
              <div key={r.id} role="listitem">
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
