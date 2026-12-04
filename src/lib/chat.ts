import { setupCourseMessageChannel, setupPresenceTracking } from "@/services/realtimeService";

export type Message = {
  id: string;
  sender_id: string;
  recipient_id?: string | null;
  content: string;
  attachment_url?: string | null;
  created_at: string;
  profiles?: { full_name?: string } | null;
  students?: { first_name?: string; last_name?: string } | null;
};

type Channel = { unsubscribe: () => void };

export function formatTime(ts: string) {
  const d = new Date(ts);
  return Date.now() - +d < 86_400_000
    ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
}

export const senderName = (m: Message) =>
  m.students?.first_name
    ? `${m.students.first_name} ${m.students.last_name}`
    : m.profiles?.full_name || "Unknown";

// live messages plus who's online, for one course. returns the cleanup
export function subscribeToChat({
  courseId,
  userId,
  presence,
  accept,
  onMessage,
  onOnline,
}: {
  courseId: string;
  userId: string;
  presence: { name?: string | null; role: string };
  accept: (m: Message) => boolean;
  onMessage: (m: Message) => void;
  onOnline: (ids: Set<string>) => void;
}) {
  const messages = setupCourseMessageChannel(courseId, {
    onMessage: (m: Message) => {
      if (m.sender_id !== userId && accept(m)) onMessage(m);
    },
  }) as unknown as Channel;
  const onSync = (state: Record<string, { user_id: string }[]>) =>
    onOnline(
      new Set(
        Object.values(state)
          .flatMap((list) => list.map((p) => p.user_id))
          .filter((id) => id !== userId),
      ),
    );
  const tracking = setupPresenceTracking(courseId, userId, presence, {
    onSync,
  } as unknown as Parameters<typeof setupPresenceTracking>[3]) as unknown as Channel;
  return () => {
    messages?.unsubscribe();
    tracking?.unsubscribe();
  };
}

export const CHAT_SCROLLBAR =
  "[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-[#cbd5e1] [&::-webkit-scrollbar-thumb:hover]:bg-[#94a3b8] [&::-webkit-scrollbar-track]:rounded [&::-webkit-scrollbar-track]:bg-[#f1f1f1]";
