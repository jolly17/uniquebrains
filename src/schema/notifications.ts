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
  "session_reminder",
  "professional_answer",
  "claim_submitted",
  "claim_decision",
  "claim_dispute",
  "course_capacity",
  "course_review",
  "new_course",
  "followed_activity",
  "report_submitted",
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
  session_reminder: {
    label: "Session reminders",
    hint: "A reminder the day before and an hour before a session.",
  },
  professional_answer: {
    label: "Professional answers",
    hint: "A verified professional answers your question.",
  },
  claim_submitted: { label: "Claims to review", hint: "For admins: someone claims a listing." },
  claim_decision: {
    label: "Your claim",
    hint: "Your claim on a listing is approved, not approved or revoked.",
  },
  claim_dispute: { label: "Disputed claims", hint: "For admins: someone disputes a claim." },
  course_capacity: {
    label: "Course filling up",
    hint: "For teachers: a course is nearly full or full.",
  },
  course_review: { label: "New reviews", hint: "For teachers: someone reviews a course." },
  new_course: {
    label: "New courses",
    hint: "A new course appears in a category you follow.",
  },
  followed_activity: {
    label: "Followed topics and questions",
    hint: "A new question in a topic you follow, or a new answer on a question you follow.",
  },
  report_submitted: { label: "Reports", hint: "For admins: someone reports a post." },
};
