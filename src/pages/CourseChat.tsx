import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { Paperclip, X } from "lucide-react";
import { toast } from "sonner";

import { ChatComposer, ChatMessage, ChatPane, OnlineDot } from "@/components/chat/Chat";
import BackButton from "@/components/BackButton";
import InfoBanner from "@/components/InfoBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { type Message, senderName, subscribeToChat } from "@/lib/chat";
import { supabase } from "@/lib/supabase";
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

const IMAGE = /\.(jpg|jpeg|png|gif|webp)$/i;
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

const ROOT = "flex min-w-0 flex-col py-4";
const H2 = "mb-4 text-2xl font-bold break-words";

export default function CourseChat({
  course,
}: {
  course?: { course_type?: string | null } | null;
}) {
  const { courseId = "" } = useParams();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [student, setStudent] = useState<string | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [file, setFile] = useState<File | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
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
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (group || !courseId || !user) return;
    getConversationThreads(courseId, user.id)
      .then((t) => setThreads((t || []) as unknown as Thread[]))
      .catch((err: unknown) => console.error("Error loading conversation threads:", err));
  }, [group, courseId, user, messages]);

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

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if ((!text.trim() && !file) || sending) return;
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
      setText("");
      clearFile();
    } catch (err) {
      console.error("Error sending message:", err);
      toast.error("Failed to send message. Please try again.");
    } finally {
      setSending(false);
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className={ROOT}>
        <p role="status" className="sr-only">
          Loading chat...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-4">
          <Skeleton className="h-8 w-full max-w-56" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={ROOT}>
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border border-border p-8 text-center">
          <p role="alert" className="text-destructive">
            {error}
          </p>
          <Button type="button" onClick={load}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!group && !student) {
    return (
      <div className={ROOT}>
        <div className="mb-6">
          <h2 className={H2}>💬 Student messages</h2>
          <InfoBanner>
            Private conversations with each student. Click on a student to view and send messages.
          </InfoBanner>
        </div>

        <div className="flex flex-col gap-3">
          {threads.length === 0 ? (
            <div className="flex items-center justify-center p-12 text-muted-foreground italic">
              <p>No students enrolled yet.</p>
            </div>
          ) : (
            threads.map((t) => (
              <Button
                key={t.student.id}
                type="button"
                onClick={() => setStudent(t.student.id)}
                variant="outline"
                aria-label={`Open messages with ${t.student.full_name}`}
                className="h-auto w-full min-w-0 flex-col items-stretch gap-1 rounded-2xl p-4 text-left whitespace-normal"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-2xl">👤</span>
                    <span className="font-semibold break-words">{t.student.full_name}</span>
                    {online.has(t.student.id) && <OnlineDot />}
                  </div>
                  {t.unreadCount > 0 && <Badge variant="destructive">{t.unreadCount}</Badge>}
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                    {t.lastMessage ? t.lastMessage.content : "No messages yet"}
                  </span>
                  {t.lastMessage && (
                    <span className="text-xs whitespace-nowrap text-muted-foreground">
                      {relativeTime(t.lastMessage.created_at)}
                    </span>
                  )}
                </div>
              </Button>
            ))
          )}
        </div>

        <div className="mt-6 p-4 text-center text-[0.875rem] text-muted-foreground italic">
          <p>Click a student to open chat</p>
        </div>
      </div>
    );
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
            <BackButton label="Back to Messages" onClick={() => setStudent(null)} />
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
          <>
            <input
              type="file"
              ref={fileRef}
              onChange={pickFile}
              className="hidden"
              accept="image/*,.pdf,.doc,.docx,.txt"
            />
            <ChatComposer
              value={text}
              onChange={setText}
              onSubmit={send}
              sending={sending}
              sendLabel={uploading ? "Uploading..." : sending ? "Sending..." : "Send"}
              canSend={!!text.trim() || !!file}
              above={
                file && (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-muted px-3 py-1 text-sm">
                    <Paperclip className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{file.name}</span>
                    <Button
                      type="button"
                      onClick={clearFile}
                      variant="ghost"
                      size="icon"
                      className="size-10"
                      aria-label="Remove attachment"
                    >
                      <X />
                    </Button>
                  </div>
                )
              }
              leading={
                <Button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={sending}
                  variant="outline"
                  size="icon"
                  className="size-11 shrink-0"
                  aria-label="Attach file"
                  title="Attach file"
                >
                  <Paperclip />
                </Button>
              }
            />
          </>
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
              {url && (
                <div className="mt-2">
                  {IMAGE.test(m.attachment_url ?? "") ? (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      <img
                        src={url}
                        alt="Attachment"
                        className="block max-h-48 max-w-full rounded-lg md:max-h-72"
                      />
                    </a>
                  ) : (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "inline-flex min-h-10 items-center gap-2 rounded-md px-3 py-2 text-sm text-inherit no-underline",
                        mine ? "bg-primary-foreground/20" : "bg-muted hover:bg-accent",
                      )}
                    >
                      <Paperclip className="size-4" /> View attachment
                    </a>
                  )}
                </div>
              )}
            </ChatMessage>
          );
        })}
      </ChatPane>
    </div>
  );
}
