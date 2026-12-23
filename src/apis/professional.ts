import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { courseKeys } from "@/apis/courses";
import {
  approveCredential,
  approveRequest,
  archiveCourse,
  confirmWorkEmail,
  findSimilarResources,
  getAdminRequests,
  getAnswersBy,
  getCardEdits,
  getCardsOf,
  getCareListingsForProfile,
  getCareMembers,
  getMyCareListings,
  getMyCareRequests,
  getMyClaim,
  getMyCredentials,
  getPendingJoinCount,
  getQuestionsBy,
  hasOpenDispute,
  leaveTeam,
  rejectCredential,
  rejectRequest,
  removeMember,
  replyToCareReview,
  replyToCourseReview,
  resolveDispute,
  reverifyCredential,
  revokeCredential,
  sendWorkEmailConfirmation,
  setEditsFrozen,
  submitClaim,
  submitCredential,
  submitDispute,
  submitRequest,
  transferOwnership,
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

export const useQuestionsBy = (userId: string, enabled = true) =>
  useQuery({
    queryKey: ["community", "questions-by", userId],
    queryFn: () => getQuestionsBy(userId),
    enabled: enabled && !!userId,
  });

export function useSubmitDispute(resourceId: string, userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: Parameters<typeof submitDispute>[2]) => submitDispute(resourceId, userId, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["care", "open-dispute", resourceId] });
      qc.invalidateQueries({ queryKey: ["admin", "disputes"] });
      toast.success("Thanks. An admin will look into it.");
    },
  });
}

export const useFindSimilarResources = (
  params: Parameters<typeof findSimilarResources>[0],
  enabled = true,
) =>
  useQuery({
    queryKey: ["care", "similar", params.name, params.city, params.milestone],
    queryFn: () => findSimilarResources(params),
    enabled: enabled && params.name.trim().length >= 2,
  });

export const useMyCredentials = (userId?: string) =>
  useQuery({
    queryKey: ["care", "credentials", userId],
    queryFn: () => getMyCredentials(userId!),
    enabled: !!userId,
  });

export function useSubmitCredential(userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: Parameters<typeof submitCredential>[1]) => submitCredential(userId, v),
    onSuccess: () => {
      trackEvent("credential_submitted");
      qc.invalidateQueries({ queryKey: ["care", "credentials", userId] });
      toast.success("Credential submitted for review.");
    },
  });
}

export function useSubmitRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: Parameters<typeof submitRequest>[0]) => submitRequest(v),
    onSuccess: (_, v) => {
      if (v.kind === "join") trackEvent("join_requested");
      qc.invalidateQueries({ queryKey: ["care", "requests"] });
      qc.invalidateQueries({ queryKey: ["care", "resources"] });
      toast.success("Request submitted. We'll review it shortly.");
    },
  });
}

export function useSendWorkEmailConfirmation() {
  return useMutation({
    mutationFn: (v: Parameters<typeof sendWorkEmailConfirmation>[0]) =>
      sendWorkEmailConfirmation(v),
    onSuccess: () => {
      trackEvent("work_email_sent");
      toast.success("Confirmation email sent. Check your inbox.");
    },
  });
}

export function useConfirmWorkEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => confirmWorkEmail(token),
    onSuccess: () => {
      trackEvent("work_email_confirmed");
      qc.invalidateQueries({ queryKey: ["care"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Work email confirmed.");
    },
  });
}

export const useCareMembers = (resourceId: string, enabled = true) =>
  useQuery({
    queryKey: ["care", "members", resourceId],
    queryFn: () => getCareMembers(resourceId),
    enabled: enabled && !!resourceId,
  });

export function useRemoveMember(resourceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeMember(resourceId, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["care", "members", resourceId] });
      qc.invalidateQueries({ queryKey: ["care", "my-listings"] });
      qc.invalidateQueries({ queryKey: ["care", "profile-listings"] });
      qc.invalidateQueries({ queryKey: ["admin", "care-requests"] });
      toast.success("Team member removed.");
    },
  });
}

export function useLeaveTeam(resourceId: string, userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => leaveTeam(resourceId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["care", "members", resourceId] });
      qc.invalidateQueries({ queryKey: ["care", "cards", userId] });
      qc.invalidateQueries({ queryKey: ["care", "my-listings", userId] });
      qc.invalidateQueries({ queryKey: ["care", "profile-listings", userId] });
      toast.success("You left the team.");
    },
  });
}

export function useTransferOwnership(resourceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (newOwnerId: string) => transferOwnership(resourceId, newOwnerId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["care", "members", resourceId] });
      qc.invalidateQueries({ queryKey: ["care", "resource", resourceId] });
      qc.invalidateQueries({ queryKey: ["care", "cards"] });
      qc.invalidateQueries({ queryKey: ["care", "my-listings"] });
      qc.invalidateQueries({ queryKey: ["care", "profile-listings"] });
      toast.success("Ownership transferred.");
    },
  });
}

export const useAdminRequests = () =>
  useQuery({
    queryKey: ["admin", "care-requests"],
    queryFn: getAdminRequests,
    staleTime: 0,
  });

export function useApproveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => approveRequest(id),
    onSuccess: () => {
      trackEvent("request_approved");
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["care"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Request approved.");
    },
  });
}

export function useRejectRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, why }: { id: string; why: string }) => rejectRequest(id, why),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["care", "requests"] });
      toast.success("Request rejected.");
    },
  });
}

export function useApproveCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => approveCredential(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["care", "credentials"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Credential approved.");
    },
  });
}

export function useRejectCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, why }: { id: string; why: string }) => rejectCredential(id, why),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["care", "credentials"] });
      toast.success("Credential rejected.");
    },
  });
}

export function useReverifyCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, expiry }: { id: string; expiry: string }) => reverifyCredential(id, expiry),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["care", "credentials"] });
      toast.success("Credential reverified.");
    },
  });
}

export function useRevokeCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, why }: { id: string; why: string }) => revokeCredential(id, why),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["care", "credentials"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Credential revoked.");
    },
  });
}

export function useSetEditsFrozen(resourceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (frozen: boolean) => setEditsFrozen(resourceId, frozen),
    onSuccess: (_, frozen) => {
      qc.invalidateQueries({ queryKey: ["care", "resource", resourceId] });
      qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success(frozen ? "Listing edits frozen." : "Listing edits unfrozen.");
    },
  });
}

export function useResolveDispute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof resolveDispute>[0]) => resolveDispute(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["care"] });
      toast.success("Dispute resolved.");
    },
  });
}

export function useReplyToCourseReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, reply }: { reviewId: string; reply: string }) =>
      replyToCourseReview(reviewId, reply),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: courseKeys.all });
      toast.success("Reply posted.");
    },
  });
}

export function useReplyToCareReview(resourceId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, reply }: { reviewId: string; reply: string }) =>
      replyToCareReview(reviewId, reply),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: resourceId ? ["care", "reviews", resourceId] : ["care", "reviews"],
      });
      toast.success("Reply posted.");
    },
  });
}

export function useArchiveCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, archived = true }: { courseId: string; archived?: boolean }) =>
      archiveCourse(courseId, archived),
    onSuccess: (_, { archived = true }) => {
      qc.invalidateQueries({ queryKey: courseKeys.all });
      toast.success(archived ? "Course archived." : "Course restored.");
    },
  });
}

export const useCardEdits = () =>
  useQuery({
    queryKey: ["admin", "card-edits"],
    queryFn: getCardEdits,
    staleTime: 0,
  });

export const useMyCareListings = (userId?: string) =>
  useQuery({
    queryKey: ["care", "my-listings", userId],
    queryFn: () => getMyCareListings(userId!),
    enabled: !!userId,
  });

export const useMyCareRequests = (userId?: string) =>
  useQuery({
    queryKey: ["care", "requests", "mine", userId],
    queryFn: () => getMyCareRequests(userId!),
    enabled: !!userId,
  });

export const useCareListingsForProfile = (userId: string) =>
  useQuery({
    queryKey: ["care", "profile-listings", userId],
    queryFn: () => getCareListingsForProfile(userId),
    enabled: !!userId,
  });

export const useHasOpenDispute = (resourceId: string, enabled = true) =>
  useQuery({
    queryKey: ["care", "open-dispute", resourceId],
    queryFn: () => hasOpenDispute(resourceId),
    enabled: enabled && !!resourceId,
  });

export const usePendingJoinCount = (resourceId: string, enabled = true) =>
  useQuery({
    queryKey: ["care", "pending-joins", resourceId],
    queryFn: () => getPendingJoinCount(resourceId),
    enabled: enabled && !!resourceId,
  });
