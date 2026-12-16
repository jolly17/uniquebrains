import { useEffect, useRef, useState, type FormEvent } from "react";

import { useAppendMessage, useMessages, useSendMessage } from "@/apis/chat";
import { ChatComposer, ChatMessage, ChatPane, OnlineDot } from "@/components/chat/Chat";
import InfoBanner from "@/components/InfoBanner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { type Message, senderName, subscribeToChat } from "@/lib/chat";
import { Skeleton } from "@/components/ui/skeleton";

const NO_MESSAGES: Message[] = [];

type Props = {
  courseId: string;
  course?: { course_type?: string | null; instructor_id?: string } | null;
};

export default function StudentChat({ courseId, course }: Props) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [online, setOnline] = useState<Set<string>>(new Set());
  const endRef = useRef<HTMLDivElement>(null);
  const group = course?.course_type === "group";
  const instructor = course?.instructor_id;

  // wait for the course, the chat type decides what to load
  const query = useMessages({
    courseId,
    userId: user?.id,
    otherId: group ? null : instructor,
    group,
    enabled: !!course,
  });
  const messages = query.data ?? NO_MESSAGES;
  const append = useAppendMessage(courseId, user?.id);
  const sendMutation = useSendMessage(courseId, user?.id);
  const sending = sendMutation.isPending;

  useEffect(() => {
    if (!courseId || !user) return;
    return subscribeToChat({
      courseId,
      userId: user.id,
      accept: (m) =>
        group ? !m.recipient_id : m.sender_id === instructor && m.recipient_id === user.id,
      onMessage: (m) => append(m, group ? null : instructor),
      onOnline: setOnline,
    });
  }, [courseId, user, group, instructor, append]);

  useEffect(() => {
    // scroll the list only, not the whole page
    const list = endRef.current?.parentElement;
    list?.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages]);

  if (!user) return null;

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || sending) return;
    sendMutation.mutate(
      { content: text.trim(), recipientId: group ? null : instructor },
      { onSuccess: () => setText("") },
    );
  };

  if (query.isPending) {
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

  if (query.isError && !query.data) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border border-border p-8 text-center">
        <p role="alert" className="text-destructive">
          Failed to load messages
        </p>
        <Button type="button" onClick={() => query.refetch()}>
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
