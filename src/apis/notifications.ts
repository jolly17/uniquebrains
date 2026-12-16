import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

import type { Channel, NotificationType } from "@/schema/notifications";
import {
  getNotifications,
  getSettings,
  getUnreadCount,
  markAllRead,
  markRead,
  saveSetting,
  unsubscribeWithToken,
} from "@/services/notificationService";
import { setupNotificationChannel } from "@/services/realtimeService";
import { trackEvent } from "@/utils/analytics";

const key = (userId?: string) => ["notifications", userId] as const;

export const useNotifications = (userId?: string) =>
  useQuery({
    queryKey: [...key(userId), "list"],
    queryFn: () => getNotifications(userId!),
    enabled: !!userId,
  });

// the bell calls this, so it also keeps the count and list live
export function useUnreadCount(userId?: string) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    const channel = setupNotificationChannel(userId, () =>
      qc.invalidateQueries({ queryKey: key(userId) }),
    );
    return () => {
      channel.unsubscribe();
    };
  }, [userId, qc]);

  return useQuery({
    queryKey: [...key(userId), "unread"],
    queryFn: () => getUnreadCount(userId!),
    enabled: !!userId,
  });
}

export function useMarkRead(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: string; type: NotificationType }) => markRead(id),
    onSuccess: (_, { type }) => {
      trackEvent("notification_opened", { type });
      qc.invalidateQueries({ queryKey: key(userId) });
    },
  });
}

export function useMarkAllRead(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => markAllRead(userId!),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(userId) }),
    onError: (error) => {
      console.error("Error marking notifications read:", error);
      toast.error("Couldn't mark them as read. Please try again.");
    },
  });
}

export const useNotificationSettings = (userId?: string) =>
  useQuery({
    queryKey: ["notification-settings", userId],
    queryFn: getSettings,
    enabled: !!userId,
  });

export function useSaveNotificationSetting(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ type, channel }: { type: NotificationType; channel: Channel }) =>
      saveSetting(userId!, type, channel),
    onSuccess: (_, { type, channel }) => {
      trackEvent("preference_changed", { type, channel });
      qc.invalidateQueries({ queryKey: ["notification-settings", userId] });
    },
    onError: (error) => {
      console.error("Error saving notification setting:", error);
      toast.error("Couldn't save that. Please try again.");
    },
  });
}

export const useUnsubscribe = () =>
  useMutation({ mutationFn: (token: string) => unsubscribeWithToken(token) });
