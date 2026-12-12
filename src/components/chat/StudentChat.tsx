import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { toast } from "sonner";

import { ChatComposer, ChatMessage, ChatPane, OnlineDot } from "@/components/chat/Chat";
import InfoBanner from "@/components/InfoBanner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { type Message, senderName, subscribeToChat } from "@/lib/chat";
import { Skeleton } from "@/components/ui/skeleton";
import { getConversation, getCourseMessages, sendMessage } from "@/services/messageService";

type Props = {
  courseId: string;
  course?: { course_type?: string | null; instructor_id?: string } | null;
};

export default function StudentChat({ courseId, course }: Props) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [online, setOnline] = useState<Set<string>>(new Set());
  const endRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!user) return null;

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const sent = await sendMessage(
        courseId,
        { content: text.trim(), recipient_id: group ? null : instructor },
        user.id,
      );
      if (sent) setMessages((prev) => [...prev, sent]);
      setText("");
    } catch (err) {
      console.error("Error sending message:", err);
      toast.error("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full">
        <p role="status" className="sr-only">
          Loading chat...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-4">
          <Skeleton className="h-9 w-full max-w-72" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border border-border p-8 text-center">
        <p role="alert" className="text-destructive">
          {error}
        </p>
        <Button type="button" onClick={load}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0">
      <h2 className="mb-4 text-2xl font-bold break-words">
        {group ? "💬 Class chat" : "💬 Chat with your instructor"}
        {!group && instructor && online.has(instructor) && (
          <OnlineDot label="Instructor is online" />
        )}
      </h2>

      <InfoBanner icon>
        {group
          ? "Chat with your instructor and classmates"
          : "Private conversation - only you and your instructor can see these messages"}
      </InfoBanner>

      <ChatPane
        endRef={endRef}
        empty={messages.length === 0}
        composer={
          <ChatComposer
            value={text}
            onChange={setText}
            onSubmit={send}
            sending={sending}
            sendLabel={sending ? "Sending..." : "Send"}
            canSend={!!text.trim()}
          />
        }
      >
        {messages.map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <ChatMessage
              key={m.id}
              mine={mine}
              time={m.created_at}
              name={
                <>
                  {mine ? "You" : senderName(m)}
                  {m.sender_id === instructor && " (Instructor)"}
                  {!mine && online.has(m.sender_id) && <OnlineDot />}
                </>
              }
            >
              {m.content}
            </ChatMessage>
          );
        })}
      </ChatPane>
    </div>
  );
}
