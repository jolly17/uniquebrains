import { supabase } from "@/lib/supabase";
import type { Channel, NotificationType } from "@/schema/notifications";

export type Notification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

export type NotificationSetting = { type: NotificationType; channel: Channel };

export async function getNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, link, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as Notification[];
}

export async function getUnreadCount(userId: string) {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
  return count ?? 0;
}

export async function markRead(id: string) {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);
  if (error) throw error;
}

export async function markAllRead(userId: string) {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

export async function getSettings(): Promise<NotificationSetting[]> {
  const { data, error } = await supabase.rpc("notification_settings");
  if (error) throw error;
  return (data ?? []) as NotificationSetting[];
}

export async function saveSetting(userId: string, type: NotificationType, channel: Channel) {
  const { error } = await supabase
    .from("notification_preferences")
    .upsert({ user_id: userId, type, channel, updated_at: new Date().toISOString() });
  if (error) throw error;
}

// the link in an email carries a signed token, no login needed
export async function unsubscribeWithToken(token: string) {
  const { error } = await supabase.functions.invoke("unsubscribe", { body: { token } });
  if (error) throw error;
}
