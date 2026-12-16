import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  addFollow,
  getFollows,
  removeFollow,
  type Follow,
  type FollowRef,
} from "@/services/followService";
import { trackEvent } from "@/utils/analytics";

const key = (userId?: string) => ["follows", userId] as const;

export const useFollows = (userId?: string) =>
  useQuery({ queryKey: key(userId), queryFn: () => getFollows(userId!), enabled: !!userId });

// every button on a page shares the one list
export const useIsFollowing = ({ kind, target }: FollowRef, userId?: string) =>
  useQuery({
    queryKey: key(userId),
    queryFn: () => getFollows(userId!),
    enabled: !!userId,
    select: (rows: Follow[]) => rows.some((f) => f.kind === kind && f.target === target),
  });

export function useToggleFollow(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ following, ...ref }: FollowRef & { following: boolean }) =>
      following ? addFollow(userId!, ref) : removeFollow(userId!, ref),
    onSuccess: (_, { kind, following }) => {
      trackEvent("follow_toggled", { kind, following });
      qc.invalidateQueries({ queryKey: key(userId) });
    },
    onError: (error) => {
      console.error("Error updating follow:", error);
      toast.error("Couldn't update that. Please try again.");
    },
  });
}
