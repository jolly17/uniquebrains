import type { RealtimeChannel } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import { withNames } from "@/services/shared";

type Wrapper = { channel: RealtimeChannel; unsubscribe: () => Promise<void> };

export const WITH_SENDER = "*, profiles!sender_id(id, role)";

const activeChannels = new Map<string, Wrapper>();
export const getActiveChannels = () => activeChannels;

export function setupCourseMessageChannel(
  courseId: string,
  callbacks: { onMessage?: (m: never) => void } = {},
) {
  if (!courseId) throw new Error("Course ID is required");
  const name = `course:${courseId}:messages`;

  const existing = activeChannels.get(name);
  if (existing) {
    if (existing.channel.state !== "closed" && existing.channel.state !== "errored")
      return existing;
    activeChannels.delete(name);
  }

  const channel = supabase
    .channel(name)
    // the channel is public, so it only carries an id. the row comes through rls
    .on("broadcast", { event: "new_message" }, async ({ payload }) => {
      const id = (payload as { id?: unknown } | null)?.id;
      if (typeof id !== "string") return;
      const { data } = await supabase
        .from("messages")
        .select(WITH_SENDER)
        .eq("id", id)
        .eq("course_id", courseId)
        .maybeSingle();
      if (!data) return;
      const [message] = await withNames([data], "sender_id").catch(() => [data]);
      callbacks.onMessage?.(message as never);
    })
    .subscribe((status, err) => {
      if (status === "CLOSED" || status === "CHANNEL_ERROR") {
        console.error("❌ Channel closed or errored", name, err);
        activeChannels.delete(name);
      }
    });

  const wrapper = {
    channel,
    unsubscribe: async () => {
      await supabase.removeChannel(channel);
      activeChannels.delete(name);
    },
  };
  activeChannels.set(name, wrapper);
  return wrapper;
}

export function setupPresenceTracking(
  courseId: string,
  userId: string,
  callbacks: { onSync?: (state: Record<string, { user_id: string }[]>) => void } = {},
) {
  if (!courseId || !userId) throw new Error("Course ID and user ID are required");
  const name = `course:${courseId}:presence`;

  const existing = activeChannels.get(name);
  if (existing) {
    console.warn(`Presence channel ${name} already exists`);
    return existing;
  }

  const channel = supabase
    .channel(name)
    .on("presence", { event: "sync" }, () =>
      callbacks.onSync?.(channel.presenceState<{ user_id: string }>()),
    )
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({ user_id: userId });
      }
    });

  const wrapper = {
    channel,
    unsubscribe: async () => {
      await channel.untrack();
      await supabase.removeChannel(channel);
      activeChannels.delete(name);
    },
  };
  activeChannels.set(name, wrapper);
  return wrapper;
}

// the table is under rls, so the channel only ever carries this user's rows
export function setupNotificationChannel(userId: string, onChange: () => void) {
  const name = `notifications:${userId}`;
  const existing = activeChannels.get(name);
  if (existing) return existing;

  const channel = supabase
    .channel(name)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      onChange,
    )
    .subscribe();

  const wrapper = {
    channel,
    unsubscribe: async () => {
      await supabase.removeChannel(channel);
      activeChannels.delete(name);
    },
  };
  activeChannels.set(name, wrapper);
  return wrapper;
}
