import { z } from "zod";

export const CHANNELS = ["in_app", "email", "digest", "off"] as const;
export const channelSchema = z.enum(CHANNELS);
export type Channel = z.infer<typeof channelSchema>;

// same list as notification_types() in the db
export const NOTIFICATION_TYPES = [
  "community_reply",
  "enrollment_new",
  "enrollment_dropped",
  "chat_message",
  "session_scheduled",
  "session_changed",
  "session_cancelled",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  in_app: "Bell only",
  email: "Bell and email",
  digest: "Bell and daily digest",
  off: "Off",
};

export const TYPE_LABELS: Record<NotificationType, { label: string; hint: string }> = {
  community_reply: {
    label: "Answers and replies",
    hint: "Someone answers your question or replies to your answer.",
  },
  enrollment_new: {
    label: "New students",
    hint: "For teachers: someone joins or asks for a place.",
  },
  enrollment_dropped: { label: "Students leaving", hint: "For teachers: someone leaves a course." },
  chat_message: { label: "Course messages", hint: "A new message in a course chat." },
  session_scheduled: { label: "New sessions", hint: "A session is added to a course you are in." },
  session_changed: { label: "Session time changes", hint: "A session moves to a new time." },
  session_cancelled: { label: "Cancelled sessions", hint: "A session is cancelled." },
};
