import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getAnswersBy,
  getCardsOf,
  getMyClaim,
  submitClaim,
  submitDispute,
  updateOwnCard,
} from "@/services/professionalService";
import { trackEvent } from "@/utils/analytics";

export const useMyClaim = (resourceId: string, userId?: string) =>
  useQuery({
    queryKey: ["care", "claim", resourceId, userId],
    queryFn: () => getMyClaim(resourceId, userId!),
    enabled: !!resourceId && !!userId,
  });

export function useSubmitClaim(resourceId: string, userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: Parameters<typeof submitClaim>[2]) => submitClaim(resourceId, userId, v),
    onSuccess: () => {
      trackEvent("claim_submitted");
      qc.invalidateQueries({ queryKey: ["care", "claim", resourceId] });
      toast.success("Claim sent. We'll review it and get back to you.");
    },
  });
}

export function useUpdateCard(resourceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: Parameters<typeof updateOwnCard>[1]) => updateOwnCard(resourceId, v),
    onSuccess: (resource) => {
      qc.setQueryData(["care", "resource", resourceId], resource);
      qc.invalidateQueries({ queryKey: ["care", "resources"] });
      toast.success("Your listing was updated");
    },
  });
}

export const useCardsOf = (userId: string) =>
  useQuery({
    queryKey: ["care", "cards", userId],
    queryFn: () => getCardsOf(userId),
    enabled: !!userId,
  });

export const useAnswersBy = (userId: string, enabled = true) =>
  useQuery({
    queryKey: ["community", "answers-by", userId],
    queryFn: () => getAnswersBy(userId),
    enabled: enabled && !!userId,
  });

export function useSubmitDispute(resourceId: string, userId: string) {
  return useMutation({
    mutationFn: (v: Parameters<typeof submitDispute>[2]) => submitDispute(resourceId, userId, v),
    onSuccess: () => toast.success("Thanks. An admin will look into it."),
  });
}
