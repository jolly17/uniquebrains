import { supabase } from "@/lib/supabase";
import { getActiveChannels, WITH_SENDER } from "@/services/realtimeService";
import { callFunction, checkCourseAccess, requireOwnCourse, withNames } from "@/services/shared";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ids go into a filter string, so only real uuids get in
const between = (a: string, b: string) => {
  if (!UUID.test(a) || !UUID.test(b)) throw new Error("Invalid user ID");
  return `and(sender_id.eq.${a},recipient_id.eq.${b}),and(sender_id.eq.${b},recipient_id.eq.${a})`;
};

type MessageInput = {
  content: string;
  recipient_id?: string | null;
  is_announcement?: boolean;
  attachment_url?: string | null;
};

export async function sendMessage(courseId: string, input: MessageInput, senderId: string) {
  if (!courseId || !senderId) throw new Error("Course ID and sender ID are required");
  if (!(await checkCourseAccess(courseId, senderId))) {
    throw new Error("Unauthorized: You do not have access to this course");
  }
  if (!input.content || input.content.trim().length === 0) {
    throw new Error("Message content is required");
  }
  if (input.content.length > 2000) {
    throw new Error("Message content must be less than 2000 characters");
  }
  if (input.recipient_id && !(await checkCourseAccess(courseId, input.recipient_id))) {
    throw new Error("Recipient does not have access to this course");
  }

  const { data: message, error } = await supabase
    .from("messages")
    .insert([
      {
        course_id: courseId,
        sender_id: senderId,
        content: input.content.trim(),
        recipient_id: input.recipient_id || null,
        is_announcement: input.is_announcement || false,
        attachment_url: input.attachment_url || null,
      },
    ])
    .select(WITH_SENDER)
    .single();
  if (error) throw new Error(`Failed to send message: ${error.message}`);

  await broadcast(courseId, { id: message.id });
  // group messages also email everyone else in the course, no need to wait for it
  if (!input.recipient_id) {
    callFunction("send-chat-notification-email", { messageId: message.id }).catch((err) =>
      console.error("Failed to send chat notification emails:", err),
    );
  }
  const [named] = await withNames([message], "sender_id");
  return named;
}

// push the saved message to everyone on the course channel. failures here are fine, it's in the db
async function broadcast(courseId: string, payload: unknown) {
  const name = `course:${courseId}:messages`;
  try {
    const channel =
      getActiveChannels().get(name)?.channel ??
      supabase.getChannels().find((c) => c.topic === name || c.topic === `realtime:${name}`);
    if (!channel) {
      console.warn("No channel found - message saved but not broadcast");
      return;
    }
    await channel.send({ type: "broadcast", event: "new_message", payload });
  } catch (error) {
    console.error("Error broadcasting message:", error);
  }
}

const BUCKET = "course-attachments";

export async function uploadAttachment(courseId: string, file: File) {
  const path = `course-chat/${courseId}/${Math.random()}.${file.name.split(".").pop()}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

// the bucket is private, so attachments need a short-lived signed url
export async function getAttachmentUrl(path: string) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}

// group messages, oldest first
export async function getCourseMessages(
  courseId: string,
  userId: string,
  limit = 50,
  before?: string,
) {
  if (!courseId || !userId) throw new Error("Course ID and user ID are required");

  let query = supabase
    .from("messages")
    .select(WITH_SENDER)
    .eq("course_id", courseId)
    .is("recipient_id", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (before) query = query.lt("created_at", before);

  // rls guards the rows anyway, so check access alongside the fetch instead of before it
  const [access, { data, error }] = await Promise.all([checkCourseAccess(courseId, userId), query]);
  if (!access) throw new Error("Unauthorized: You do not have access to this course");
  if (error) throw new Error(`Failed to fetch messages: ${error.message}`);
  return withNames((data || []).reverse(), "sender_id");
}

// one on one messages between two people, oldest first
export async function getConversation(
  courseId: string,
  userId: string,
  otherUserId: string,
  limit = 50,
  before?: string,
) {
  if (!courseId || !userId || !otherUserId) {
    throw new Error("Course ID, user ID, and other user ID are required");
  }
  let query = supabase
    .from("messages")
    .select(WITH_SENDER)
    .eq("course_id", courseId)
    .or(between(userId, otherUserId))
    .order("created_at", { ascending: false })
    .limit(limit);
  if (before) query = query.lt("created_at", before);

  const [mine, theirs, { data, error }] = await Promise.all([
    checkCourseAccess(courseId, userId),
    checkCourseAccess(courseId, otherUserId),
    query,
  ]);
  if (!mine || !theirs) {
    throw new Error("Unauthorized: One or both users do not have access to this course");
  }
  if (error) throw new Error(`Failed to fetch conversation: ${error.message}`);
  return withNames((data || []).reverse(), "sender_id");
}

type ThreadStudent = { id: string; full_name: string; avatar_url: string | null };
type LastMessage = { created_at: string; content: string };

// the instructor's inbox: one thread per active student, most recent first
export async function getConversationThreads(courseId: string, instructorId: string) {
  if (!courseId || !instructorId) throw new Error("Course ID and instructor ID are required");

  const [, { data: enrollments, error }] = await Promise.all([
    requireOwnCourse(
      courseId,
      instructorId,
      "You can only view conversations for your own courses",
      "instructor_id, course_type",
    ),
    supabase
      .from("enrollments")
      .select("student_id, profiles!student_id(id)")
      .eq("course_id", courseId)
      .eq("status", "active"),
  ]);
  if (error) throw new Error(`Failed to fetch enrollments: ${error.message}`);

  // last message per student, all at once
  const students = await withNames(enrollments ?? [], "student_id");
  const threads = await Promise.all(
    students
      .filter((e) => e.profiles && e.student_id)
      .map(async (e) => {
        const { data: lastMessage, error: messageError } = await supabase
          .from("messages")
          .select("created_at, content")
          .eq("course_id", courseId)
          .or(between(instructorId, e.student_id))
          .order("created_at", { ascending: false })
          .limit(1)
          .single();
        return {
          student: e.profiles as unknown as ThreadStudent,
          lastMessage: (messageError ? null : lastMessage) as LastMessage | null,
          unreadCount: 0,
        };
      }),
  );

  return threads.sort((a, b) => {
    if (!a.lastMessage || !b.lastMessage) return +!a.lastMessage - +!b.lastMessage;
    return +new Date(b.lastMessage.created_at) - +new Date(a.lastMessage.created_at);
  });
}
