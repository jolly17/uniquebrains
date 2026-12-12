import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addSource,
  approveBenefit,
  getBenefitsByStatus,
  getPublishedBenefits,
  getSources,
  rejectBenefit,
  updateBenefit,
  type Benefit,
  type BenefitStatus,
} from "@/services/benefitsService";

export const useBenefits = () =>
  useQuery({ queryKey: ["benefits", "published"], queryFn: getPublishedBenefits });

// admin review queue, null while the sources tab is open
export const useBenefitsByStatus = (status: BenefitStatus | null) =>
  useQuery({
    queryKey: ["benefits", "status", status],
    queryFn: () => getBenefitsByStatus(status!),
    enabled: !!status,
    staleTime: 0,
  });

export const useBenefitSources = (enabled: boolean) =>
  useQuery({ queryKey: ["benefits", "sources"], queryFn: getSources, enabled, staleTime: 0 });

export function useReviewBenefit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ benefit, approve }: { benefit: Benefit; approve: boolean }) =>
      approve ? approveBenefit(benefit) : rejectBenefit(benefit.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["benefits"] }),
  });
}

export function useUpdateBenefit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: Record<string, unknown> }) =>
      updateBenefit(id, fields),
    onSuccess: (updated) => {
      // patch in place so the edited offer doesn't jump to the top
      qc.setQueriesData<Benefit[]>({ queryKey: ["benefits", "status"] }, (rows) =>
        rows?.map((b) => (b.id === updated.id ? updated : b)),
      );
      return qc.invalidateQueries({ queryKey: ["benefits", "published"] });
    },
  });
}

export function useAddBenefitSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addSource,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["benefits", "sources"] }),
  });
}
