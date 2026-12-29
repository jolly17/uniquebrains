import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import type { Resource } from "@/components/ResourceCard";
import {
  createResourceReview,
  getResourceById,
  getResourceReviews,
  hasReviewed,
  getResourcesByMilestoneAndLocation,
  getResourcesInBounds,
  updateResourceAddress,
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

export const useCareResource = (id: string) =>
  useQuery({
    queryKey: ["care", "resource", id],
    queryFn: () => getResourceById(id),
    enabled: !!id,
  });

export const useCareReviews = (resourceId: string) =>
  useQuery({
    queryKey: ["care", "reviews", resourceId],
    queryFn: () => getResourceReviews(resourceId),
    enabled: !!resourceId,
  });

export const useHasReviewed = (resourceId: string, userId?: string) =>
  useQuery({
    queryKey: ["care", "reviews", resourceId, "mine", userId],
    queryFn: () => hasReviewed(resourceId),
    enabled: !!resourceId && !!userId,
  });

// errors show inline on the page
export function useUpdateAddress(resourceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fields: Parameters<typeof updateResourceAddress>[1]) =>
      updateResourceAddress(resourceId, fields),
    onSuccess: (resource) => {
      qc.setQueryData(["care", "resource", resourceId], resource);
      qc.invalidateQueries({ queryKey: ["care", "resources"] });
    },
  });
}

export function useSubmitReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createResourceReview,
    onSuccess: (_, { resource_id }) => {
      qc.invalidateQueries({ queryKey: ["care", "reviews", resource_id] });
      toast.success("Thank you! Your review has been submitted.");
    },
    onError: (error) => console.error("Error submitting review:", error),
  });
}
