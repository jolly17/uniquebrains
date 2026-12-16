import { lazy, Suspense, type ComponentProps } from "react";

import { Skeleton } from "@/components/ui/skeleton";

const InteractiveMap = lazy(() => import("@/components/InteractiveMap"));

type MapProps = ComponentProps<typeof InteractiveMap>;

export function MapPanel({
  resources,
  mapCenter,
  onMapMove,
  onResourceClick,
  onLocationFound,
  hoveredId,
  onMarkerHover,
}: Pick<
  MapProps,
  "resources" | "mapCenter" | "onMapMove" | "onResourceClick" | "onLocationFound" | "onMarkerHover"
> & { hoveredId: string | null }) {
  return (
    <aside
      aria-label="Interactive map"
      className="h-[45dvh] min-h-72 min-w-0 max-lg:order-first lg:sticky lg:top-[var(--site-header-clearance)] lg:h-[min(720px,calc(100dvh-var(--site-header-clearance)-1rem))]"
    >
      <Suspense
        fallback={
          <>
            <p role="status" className="sr-only">
              Loading map...
            </p>
            <Skeleton aria-hidden="true" className="size-full rounded-2xl" />
          </>
        }
      >
        <InteractiveMap
          resources={resources}
          mapCenter={mapCenter}
          onMapMove={onMapMove}
          onResourceClick={onResourceClick}
          onLocationFound={onLocationFound}
          hoveredResourceId={hoveredId}
          onMarkerHover={onMarkerHover}
        />
      </Suspense>
    </aside>
  );
}
