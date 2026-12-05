import {
  Conversation,
  ConversationList,
  MainContainer,
  Sidebar,
} from "@chatscope/chat-ui-kit-react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";

import ChatPane from "@/components/chat/ChatPane";
import { Button } from "@/components/ui/button";
import { BTN_LIP, NOTE } from "@/lib/styles";
import { useAuth } from "@/context/AuthContext";
import { type Message, senderName, subscribeToChat } from "@/lib/chat";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import {
  getConversation,
  getConversationThreads,
  getCourseMessages,
  sendMessage,
} from "@/services/messageService";

type Thread = {
  student: { id: string; full_name: string };
  unreadCount: number;
  lastMessage?: { content: string; created_at: string } | null;
};

function relativeTime(ts?: string) {
  if (!ts) return "";
  const mins = Math.floor((Date.now() - +new Date(ts)) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function CourseChat({
  course,
}: {
  course?: { course_type?: string | null } | null;
}) {
  const { courseId = "" } = useParams();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [student, setStudent] = useState<string | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [urls, setUrls] = useState<Record<string, string>>({});
  const group = course?.course_type === "group";

  const load = useCallback(async () => {
    // wait for the course, the chat type decides what to load
    if (!user || !course) return;
    setLoading(true);
    setError("");
    try {
      const data = group
        ? await getCourseMessages(courseId, user.id)
        : student
          ? await getConversation(courseId, user.id, student)
          : [];
      setMessages(data || []);
    } catch (err) {
      console.error("Error loading messages:", err);
      setError("Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, [courseId, user, course, group, student]);

  useEffect(() => {
    if (!courseId || !user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();

    return subscribeToChat({
      courseId,
      userId: user.id,
      accept: (m) =>
        group
          ? !m.recipient_id
          : !!student && m.sender_id === student && m.recipient_id === user.id,
      onMessage: (m) => setMessages((prev) => [...prev, m]),
      onOnline: setOnline,
    });
  }, [courseId, user, group, student, load]);

  // attachments live in a private bucket, so each one needs a short-lived signed url
  useEffect(() => {
    const missing = messages
      .map((m) => m.attachment_url)
      .filter((p): p is string => !!p && !urls[p]);
    if (!missing.length) return;
    let live = true;
    (async () => {
      const found: Record<string, string> = {};
      const { data } = await supabase.storage
        .from("course-attachments")
        .createSignedUrls(missing, 3600);
      for (const d of data ?? []) if (d.path && d.signedUrl) found[d.path] = d.signedUrl;
      if (live && Object.keys(found).length) setUrls((prev) => ({ ...prev, ...found }));
    })();
    return () => {
      live = false;
    };
  }, [messages, urls]);

  useEffect(() => {
    if (group || !courseId || !user) return;
    getConversationThreads(courseId, user.id)
      .then((t) => setThreads((t || []) as unknown as Thread[]))
      .catch((err: unknown) => console.error("Error loading conversation threads:", err));
  }, [group, courseId, user, messages]);

  if (!user) return null;

  const send = async (text: string, file: File | null) => {
    if ((!text.trim() && !file) || sending) return false;
    setSending(true);
    setUploading(true);
    try {
      let attachment: string | null = null;
      if (file) {
        const path = `course-chat/${courseId}/${Math.random()}.${file.name.split(".").pop()}`;
        const { error } = await supabase.storage.from("course-attachments").upload(path, file);
        if (error) throw error;
        attachment = path;
      }
      const sent = await sendMessage(
        courseId,
        {
          content: text.trim() || (file ? `Shared a file: ${file.name}` : ""),
          recipient_id: !group && student ? student : null,
          attachment_url: attachment,
        },
        user.id,
      );
      if (sent) setMessages((prev) => [...prev, sent]);
      return true;
    } catch (err) {
      console.error("Error sending message:", err);
      toast.error("Failed to send message. Please try again.");
      return false;
    } finally {
      setSending(false);
      setUploading(false);
    }
  };

  if (error) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg text-(--danger)">{error}</p>
        <Button className={BTN_LIP.default} onClick={load}>
          Try Again
        </Button>
      </div>
    );
  }

  const studentName = threads.find((t) => t.student.id === student)?.student.full_name ?? "";
  const nameFor = (m: Message, mine: boolean) =>
    mine ? (group ? "You (Instructor)" : "You") : senderName(m);

  const pane = (
    <ChatPane
      messages={messages}
      meId={user.id}
      loading={loading}
      nameFor={nameFor}
      title={group ? "Group Chat" : `Chat with ${studentName}`}
      info={
        group
          ? online.size > 0
            ? `All students can see these messages, ${online.size} online`
            : "All students can see these messages"
          : student && online.has(student)
            ? "Online"
            : `Private conversation - only you and ${studentName} can see these messages.`
      }
      onBack={group ? undefined : () => setStudent(null)}
      onSend={send}
      sending={sending}
      uploading={uploading}
      attachments={urls}
    />
  );

  return (
    <div>
      <h2 className="mb-3 text-2xl text-(--ink)">{group ? "Group Chat" : "Student Messages"}</h2>
      <p className={cn(NOTE, "mb-4")}>
        {group
          ? "All students can see these messages. Use this space to share updates, answer questions, and build community."
          : "Private conversations with each student. Click on a student to view and send messages."}
      </p>
      <div className="chat-kit h-[calc(100vh-300px)] min-h-[500px] max-md:h-[calc(100vh-250px)] max-md:min-h-[420px]">
        {group ? (
          <div className="flex h-full overflow-hidden rounded-2xl border-[1.5px] border-(--line)">
            {pane}
          </div>
        ) : (
          <MainContainer responsive={false}>
            <Sidebar position="left" className={cn(student && "max-md:hidden!")}>
              <ConversationList>
                {threads.length === 0 ? (
                  <div className="chat-side-empty">No students enrolled yet.</div>
                ) : (
                  threads.map((t) => (
                    <Conversation
                      key={t.student.id}
                      name={t.student.full_name}
                      info={
                        online.has(t.student.id)
                          ? "Online"
                          : (t.lastMessage?.content ?? "No messages yet")
                      }
                      lastActivityTime={t.lastMessage ? relativeTime(t.lastMessage.created_at) : ""}
                      unreadCnt={t.unreadCount}
                      active={t.student.id === student}
                      onClick={() => setStudent(t.student.id)}
                    />
                  ))
                )}
              </ConversationList>
            </Sidebar>
            {student ? (
              pane
            ) : (
              <div className="chat-placeholder max-md:hidden">Click a student to open chat</div>
            )}
          </MainContainer>
        )}
      </div>
    </div>
  );
}
