import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import type { Resource } from "@/components/ResourceCard";
import {
  getFilterValues,
  getResourcesByMilestoneAndLocation,
  getResourcesInBounds,
} from "@/services/careResourceService";

type Bounds = { north: number; south: number; east: number; west: number };

export const useCareResources = (milestone: string) =>
  useQuery({
    queryKey: ["care", "resources", milestone],
    queryFn: () =>
      getResourcesByMilestoneAndLocation({ milestone, radiusMiles: 50 }) as Promise<Resource[]>,
    enabled: !!milestone,
  });

// the bounds only reach the query key after the map has sat still for a bit, so panning doesn't spam requests
export const useCareResourcesInBounds = (milestone: string, bounds: Bounds | null, delay = 500) => {
  const [settled, setSettled] = useState(bounds);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(bounds), delay);
    return () => clearTimeout(timer);
  }, [bounds, delay]);

  return useQuery({
    queryKey: ["care", "resources", milestone, "bounds", settled],
    queryFn: () => getResourcesInBounds(milestone, settled!) as Promise<Resource[]>,
    enabled: !!milestone && !!settled,
    // keep the old pins while new ones load, but never from another milestone
    placeholderData: (prev, prevQuery) => (prevQuery?.queryKey[2] === milestone ? prev : undefined),
  });
};

export const useCareFilterValues = (milestone: string, column: "tags" | "condition") =>
  useQuery({
    queryKey: ["care", "filters", milestone, column],
    queryFn: () => getFilterValues(milestone, column),
    enabled: !!milestone,
  });
