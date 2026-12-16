import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";

import {
  useAppendMessage,
  useAttachmentUrls,
  useMessages,
  useSendMessage,
  useThreads,
} from "@/apis/chat";
import { ChatMessage, ChatPane, OnlineDot } from "@/components/chat/Chat";
import BackButton from "@/components/BackButton";
import InfoBanner from "@/components/InfoBanner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { type Message, senderName, subscribeToChat } from "@/lib/chat";
import { Attachment } from "./components/attachment";
import { ChatLoading } from "./components/chat-loading";
import { Composer } from "./components/composer";
import { ThreadList } from "./components/thread-list";
import { H2, ROOT } from "./constants";
import type { Thread } from "./types";

const NO_MESSAGES: Message[] = [];

export default function CourseChat({
  course,
}: {
  course?: { course_type?: string | null } | null;
}) {
  const { courseId = "" } = useParams();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [student, setStudent] = useState<string | null>(null);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [file, setFile] = useState<File | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const group = course?.course_type === "group";
  const inChat = group || !!student;

  // wait for the course, the chat type decides what to load
  const query = useMessages({
    courseId,
    userId: user?.id,
    otherId: group ? null : student,
    group,
    enabled: !!course && inChat,
  });
  const messages = query.data ?? NO_MESSAGES;
  const threadsQuery = useThreads(courseId, user?.id, !group);
  const threads = (threadsQuery.data ?? []) as unknown as Thread[];
  const urls = useAttachmentUrls(messages.flatMap((m) => m.attachment_url || []));
  const append = useAppendMessage(courseId, user?.id);
  const sendMutation = useSendMessage(courseId, user?.id);
  const sending = sendMutation.isPending;

  useEffect(() => {
    if (!courseId || !user) return;
    return subscribeToChat({
      courseId,
      userId: user.id,
      accept: (m) =>
        group
          ? !m.recipient_id
          : !!student && m.sender_id === student && m.recipient_id === user.id,
      onMessage: (m) => append(m, group ? null : student),
      onOnline: setOnline,
    });
  }, [courseId, user, group, student, append]);

  useEffect(() => {
    // scroll the list only, not the whole page
    const list = endRef.current?.parentElement;
    list?.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages]);

  if (!user) return null;

  const clearFile = () => {
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const pickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) return toast.error("File size must be less than 10MB");
    setFile(f);
  };

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if ((!text.trim() && !file) || sending) return;
    sendMutation.mutate(
      {
        content: text.trim() || (file ? `Shared a file: ${file.name}` : ""),
        recipientId: !group && student ? student : null,
        file,
      },
      {
        onSuccess: () => {
          setText("");
          clearFile();
        },
      },
    );
  };

  if (!course || (inChat && query.isPending)) {
    return <ChatLoading />;
  }

  if (query.isError && !query.data) {
    return (
      <div className={ROOT}>
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border border-border p-8 text-center">
          <p role="alert" className="text-destructive">
            Failed to load messages
          </p>
          <Button type="button" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!group && !student) {
    return <ThreadList threads={threads} online={online} onOpen={setStudent} />;
  }

  const studentName = threads.find((t) => t.student.id === student)?.student.full_name ?? "";

  return (
    <div className={ROOT}>
      <div className="mb-6">
        {group ? (
          <>
            <h2 className={H2}>💬 Group chat</h2>
            <InfoBanner>
              All students can see these messages. Use this space to share updates, answer
              questions, and build community.
            </InfoBanner>
          </>
        ) : (
          <>
            <BackButton
              label="Back to Messages"
              onClick={() => {
                setStudent(null);
                threadsQuery.refetch();
              }}
            />
            <h2 className={H2}>
              💬 Chat with {studentName}
              {student && online.has(student) && <OnlineDot />}
            </h2>
            <InfoBanner>
              Private conversation - only you and {studentName} can see these messages.
            </InfoBanner>
          </>
        )}
      </div>

      <ChatPane
        endRef={endRef}
        empty={messages.length === 0}
        composer={
          <Composer
            fileRef={fileRef}
            file={file}
            onPickFile={pickFile}
            onClearFile={clearFile}
            text={text}
            onTextChange={setText}
            onSend={send}
            sending={sending}
          />
        }
      >
        {messages.map((m) => {
          const mine = m.sender_id === user.id;
          const url = m.attachment_url ? urls[m.attachment_url] : undefined;
          return (
            <ChatMessage
              key={m.id}
              mine={mine}
              time={m.created_at}
              name={
                <>
                  {mine ? (group ? "You (Instructor)" : "You") : senderName(m)}
                  {group && !mine && online.has(m.sender_id) && <OnlineDot />}
                </>
              }
            >
              {m.content}
              {url && <Attachment url={url} path={m.attachment_url ?? ""} mine={mine} />}
            </ChatMessage>
          );
        })}
      </ChatPane>
    </div>
  );
}
