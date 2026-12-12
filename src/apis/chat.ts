import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";

import type { Message } from "@/lib/chat";
import {
  getAttachmentUrl,
  getConversation,
  getConversationThreads,
  getCourseMessages,
  sendMessage,
  uploadAttachment,
} from "@/services/messageService";

// otherId is null for the group chat
const keys = {
  messages: (courseId: string, userId?: string, otherId?: string | null) =>
    ["chat", "messages", { courseId, userId, otherId: otherId || null }] as const,
  threads: (courseId: string) => ["chat", "threads", courseId] as const,
};

type MessagesParams = {
  courseId: string;
  userId?: string;
  otherId?: string | null;
  group: boolean;
  enabled: boolean;
};

export const useMessages = ({ courseId, userId, otherId, group, enabled }: MessagesParams) =>
  useQuery({
    queryKey: keys.messages(courseId, userId, otherId),
    queryFn: (): Promise<Message[]> =>
      group
        ? getCourseMessages(courseId, userId!)
        : getConversation(courseId, userId!, otherId ?? ""),
    enabled: enabled && !!courseId && !!userId,
    // always reload when a chat is opened, nothing is listening while it's closed
    staleTime: 0,
    gcTime: 0,
  });

export function useAppendMessage(courseId: string, userId?: string) {
  const qc = useQueryClient();
  return useCallback(
    (message: Message, otherId?: string | null) => {
      qc.setQueryData<Message[]>(
        keys.messages(courseId, userId, otherId),
        (prev) => prev && [...prev, message],
      );
      qc.invalidateQueries({ queryKey: keys.threads(courseId) });
    },
    [qc, courseId, userId],
  );
}

type Outgoing = { content: string; recipientId?: string | null; file?: File | null };

export function useSendMessage(courseId: string, userId?: string) {
  const append = useAppendMessage(courseId, userId);
  return useMutation({
    mutationFn: async ({ content, recipientId, file }: Outgoing) => {
      const attachment_url = file ? await uploadAttachment(courseId, file) : null;
      return sendMessage(courseId, { content, recipient_id: recipientId, attachment_url }, userId!);
    },
    onSuccess: (sent, { recipientId }) => {
      if (sent) append(sent as Message, recipientId);
    },
    onError: (error) => {
      console.error("Error sending message:", error);
      toast.error("Failed to send message. Please try again.");
    },
  });
}

export const useThreads = (courseId: string, userId: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: keys.threads(courseId),
    queryFn: () => getConversationThreads(courseId, userId!),
    enabled: enabled && !!courseId && !!userId,
    staleTime: 0,
  });

// path -> signed url, one query each so existing urls don't change when a message arrives
export function useAttachmentUrls(paths: string[]) {
  const unique = [...new Set(paths)];
  const results = useQueries({
    queries: unique.map((path) => ({
      queryKey: ["chat", "attachment", path],
      queryFn: () => getAttachmentUrl(path),
      staleTime: 50 * 60_000,
    })),
  });
  return Object.fromEntries(unique.map((path, i) => [path, results[i].data]));
}
