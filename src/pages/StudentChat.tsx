import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import ChatPane from "@/components/chat/ChatPane";
import { Button } from "@/components/ui/button";
import { BTN_LIP, NOTE } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { type Message, senderName, subscribeToChat } from "@/lib/chat";
import { getConversation, getCourseMessages, sendMessage } from "@/services/messageService";

type Props = {
  courseId: string;
  course?: { course_type?: string | null; instructor_id?: string } | null;
};

export default function StudentChat({ courseId, course }: Props) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [online, setOnline] = useState<Set<string>>(new Set());
  const group = course?.course_type === "group";
  const instructor = course?.instructor_id;

  const load = useCallback(async () => {
    // wait for the course, the chat type decides what to load
    if (!user || !course) return;
    setLoading(true);
    setError("");
    try {
      const data = group
        ? await getCourseMessages(courseId, user.id)
        : await getConversation(courseId, user.id, instructor ?? "");
      setMessages(data || []);
    } catch (err) {
      console.error("Error loading messages:", err);
      setError("Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, [courseId, user, course, group, instructor]);

  useEffect(() => {
    if (!courseId || !user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    return subscribeToChat({
      courseId,
      userId: user.id,
      accept: (m) =>
        group ? !m.recipient_id : m.sender_id === instructor && m.recipient_id === user.id,
      onMessage: (m) => setMessages((prev) => [...prev, m]),
      onOnline: setOnline,
    });
  }, [courseId, user, group, instructor, load]);

  if (!user) return null;

  const send = async (text: string) => {
    if (!text.trim() || sending) return false;
    setSending(true);
    try {
      const sent = await sendMessage(
        courseId,
        { content: text.trim(), recipient_id: group ? null : instructor },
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

  const nameFor = (m: Message) =>
    senderName(m) + (m.sender_id === instructor ? " (Instructor)" : "");
  const live = group
    ? online.size > 0
      ? `${online.size} online`
      : undefined
    : instructor && online.has(instructor)
      ? "Instructor is online"
      : undefined;

  return (
    <div>
      <h2 className="mb-3 text-2xl text-(--ink)">
        {group ? "Class Chat" : "Chat with Your Instructor"}
      </h2>
      <p className={cn(NOTE, "mb-4")}>
        {group
          ? "Chat with your instructor and classmates"
          : "Private conversation - only you and your instructor can see these messages"}
      </p>
      <div className="chat-kit flex h-[600px] overflow-hidden rounded-2xl border-[1.5px] border-(--line) max-md:h-[500px]">
        <ChatPane
          messages={messages}
          meId={user.id}
          loading={loading}
          nameFor={nameFor}
          title={group ? "Class Chat" : "Your instructor"}
          info={live ?? (group ? "You, your instructor and classmates" : "Private conversation")}
          onSend={send}
          sending={sending}
        />
      </div>
    </div>
  );
}
