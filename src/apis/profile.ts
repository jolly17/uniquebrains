import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { updatePassword } from "@/lib/auth";
import { getFullName, updateProfile } from "@/services/accountService";

export const useFullName = (userId?: string, enabled = true) =>
  useQuery({
    queryKey: ["profile", "fullName", userId],
    queryFn: () => getFullName(userId!),
    enabled: enabled && !!userId,
  });

type Update = { userId: string; updates: Record<string, unknown> };

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, updates }: Update) => updateProfile(userId, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile updated");
    },
    onError: (error) => {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile. Please try again.");
    },
  });
}

// no toasts, role selection shows its own banner
export function useSetRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      updateProfile(userId, { role }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
    onError: (error) => console.error("Error updating role:", error),
  });
}

export const useUpdatePassword = () =>
  useMutation({
    mutationFn: async (password: string) => {
      const { error } = await updatePassword(password);
      if (error) throw error;
    },
    onSuccess: () => toast.success("Password updated"),
  });
