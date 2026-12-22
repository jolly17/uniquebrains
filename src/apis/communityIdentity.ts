import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import {
  canUsePublicIdentity,
  confirmCommunityIdentity,
  deletePublicIdentityPhoto,
  setCommunityHandle,
  setCommunityIdentityMode,
  suggestAvailableHandle,
  updateAvatarKey,
  uploadPublicIdentityPhoto,
} from "@/services/communityIdentityService";

export function useCanUsePublicIdentity(userId?: string) {
  return useQuery({
    queryKey: ["profile", "canUsePublicIdentity", userId],
    queryFn: canUsePublicIdentity,
    enabled: !!userId,
  });
}

export function useSuggestHandle() {
  return useMutation({
    mutationFn: suggestAvailableHandle,
    onError: () => toast.error("Could not suggest a new community name. Please try again."),
  });
}

export function useSetCommunityHandle() {
  const qc = useQueryClient();
  const { refreshProfile } = useAuth();
  return useMutation({
    mutationFn: setCommunityHandle,
    onSuccess: async () => {
      await refreshProfile();
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Community name updated");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Could not update community name.");
    },
  });
}

export function useConfirmCommunityIdentity() {
  const qc = useQueryClient();
  const { refreshProfile } = useAuth();
  return useMutation({
    mutationFn: confirmCommunityIdentity,
    onSuccess: async () => {
      await refreshProfile();
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Could not confirm community identity.");
    },
  });
}

export function useUpdateAvatarKey() {
  const qc = useQueryClient();
  const { refreshProfile } = useAuth();
  return useMutation({
    mutationFn: ({ userId, avatarKey }: { userId: string; avatarKey: string }) =>
      updateAvatarKey(userId, avatarKey),
    onSuccess: async () => {
      await refreshProfile();
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Avatar updated");
    },
    onError: () => {
      toast.error("Could not update avatar. Please try again.");
    },
  });
}

export function useSetCommunityIdentityMode() {
  const qc = useQueryClient();
  const { user, refreshProfile } = useAuth();
  return useMutation({
    mutationFn: async (params: {
      mode: "avatar" | "public";
      publicName?: string | null;
      publicPhotoUrl?: string | null;
    }) => {
      const updated = await setCommunityIdentityMode(params);
      if (params.mode === "avatar" && user) {
        await deletePublicIdentityPhoto(user.id);
      }
      return updated;
    },
    onSuccess: async () => {
      await refreshProfile();
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Community identity updated");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Could not update community identity.");
    },
  });
}

export function useUploadPublicIdentityPhoto() {
  return useMutation({
    mutationFn: ({ userId, file }: { userId: string; file: File }) =>
      uploadPublicIdentityPhoto(userId, file),
    onError: (err: Error) => {
      toast.error(err.message || "Could not upload photo.");
    },
  });
}
