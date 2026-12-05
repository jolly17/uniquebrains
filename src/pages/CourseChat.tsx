import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import InfoBanner from "@/components/InfoBanner";
import { useAuth } from "@/context/AuthContext";
import { CHAT_SCROLLBAR, type Message, formatTime, senderName, subscribeToChat } from "@/lib/chat";
import { supabase } from "@/lib/supabase";
import { Skeleton } from "@/components/ui/skeleton";
import { BTN_PRIMARY } from "@/lib/styles";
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

const IMAGE = /\.(jpg|jpeg|png|gif|webp)$/i;
const ONLINE = (
  <span className="online-indicator" title="Online">
    🟢
  </span>
);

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

const ROOT =
  "flex h-[calc(100vh-300px)] min-h-[500px] flex-col py-4 max-md:h-[calc(100vh-250px)] max-md:min-h-[400px]";
const H2 = "mb-4 text-[1.5rem] font-bold text-(--text-primary)";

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
    if (f.size > 10 * 1024 * 1024) return alert("File size must be less than 10MB");
    setFile(f);
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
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
      alert("Failed to send message. Please try again.");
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
        <div aria-hidden="true" className="flex flex-1 flex-col">
          <Skeleton className="mb-4 h-8 w-56" />
          <Skeleton className="mb-6 h-14 w-full rounded-xl" />
          <div className="mb-4 flex flex-1 flex-col gap-4 rounded-xl border border-(--border-color) bg-white p-6 dark:bg-[#1f2937]">
            {["self-start w-1/2", "self-end w-2/5", "self-start w-3/5", "self-end w-1/3"].map(
              (c) => (
                <div key={c} className={cn("flex flex-col gap-1.5", c)}>
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-14 w-full rounded-xl" />
                </div>
              ),
            )}
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-13 w-14 rounded-lg" />
            <Skeleton className="h-13 flex-1 rounded-lg" />
            <Skeleton className="h-13 w-[100px] rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={ROOT}>
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8 text-center text-[#ef4444]">
          <p className="text-[18px] text-[#dc2626]">{error}</p>
          <button type="button" onClick={load} className={cn(BTN_PRIMARY, "mt-4")}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!group && !student) {
    return (
      <div className={ROOT}>
        <div className="mb-6">
          <h2 className={H2}>💬 Student Messages</h2>
          <InfoBanner>
            Private conversations with each student. Click on a student to view and send messages.
          </InfoBanner>
        </div>

        <div className="flex flex-col gap-3">
          {threads.length === 0 ? (
            <div className="flex items-center justify-center p-12 text-(--text-secondary) italic">
              <p>No students enrolled yet.</p>
            </div>
          ) : (
            threads.map((t) => (
              <div
                key={t.student.id}
                onClick={() => setStudent(t.student.id)}
                role="button"
                tabIndex={0}
                className="cursor-pointer rounded-xl border border-(--border-color) bg-white p-5 transition-all duration-200 hover:-translate-y-px hover:border-(--primary-color) hover:shadow-[0_2px_8px_rgba(79,70,229,0.1)] focus:outline-2 focus:outline-offset-2 focus:outline-(--primary-color) max-md:p-4 dark:bg-[#1f2937]"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-[1.5rem]">👤</span>
                    <span className="text-[1rem] font-semibold text-(--text-primary)">
                      {t.student.full_name}
                    </span>
                    {online.has(t.student.id) && ONLINE}
                  </div>
                  {t.unreadCount > 0 && (
                    <span className="rounded-2xl bg-[#dc2626] px-2.5 py-1 text-[0.75rem] font-semibold tracking-[0.025em] text-white uppercase">
                      {t.unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-4 max-md:flex-col max-md:items-start max-md:gap-1">
                  <span className="flex-1 truncate text-[0.875rem] text-(--text-secondary)">
                    {t.lastMessage ? t.lastMessage.content : "No messages yet"}
                  </span>
                  {t.lastMessage && (
                    <span className="text-[0.75rem] whitespace-nowrap text-(--text-secondary)">
                      {relativeTime(t.lastMessage.created_at)}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 p-4 text-center text-[0.875rem] text-(--text-secondary) italic">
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
            <h2 className={H2}>💬 Group Chat</h2>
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
              {student && online.has(student) && ONLINE}
            </h2>
            <InfoBanner>
              Private conversation - only you and {studentName} can see these messages.
            </InfoBanner>
          </>
        )}
      </div>

      <div
        className={cn(
          "mb-4 flex flex-1 flex-col gap-4 overflow-y-auto rounded-xl border border-(--border-color) bg-white p-6 dark:bg-[#1f2937]",
          CHAT_SCROLLBAR,
        )}
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-(--text-secondary) italic">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === user.id;
            const url = m.attachment_url ? urls[m.attachment_url] : undefined;
            return (
              <div
                key={m.id}
                className={cn(
                  "flex max-w-[70%] animate-slide-in flex-col max-md:max-w-[85%]",
                  mine ? "self-end" : "self-start",
                )}
              >
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      "text-[0.875rem] font-semibold",
                      mine ? "text-(--primary-color)" : "text-(--text-primary)",
                    )}
                  >
                    {mine ? (group ? "You (Instructor)" : "You") : senderName(m)}
                    {group && !mine && online.has(m.sender_id) && ONLINE}
                  </span>
                  <span className="text-[0.75rem] whitespace-nowrap text-(--text-secondary)">
                    {formatTime(m.created_at)}
                  </span>
                </div>
                <div
                  className={cn(
                    "rounded-xl px-4 py-3.5 leading-[1.5] wrap-break-word",
                    mine
                      ? "rounded-br-sm bg-(--primary-color) text-white"
                      : "rounded-bl-sm border border-(--border-color) bg-white text-(--text-primary) dark:bg-[#111827]",
                  )}
                >
                  {m.content}
                  {url && (
                    <div className="mt-2">
                      {IMAGE.test(m.attachment_url ?? "") ? (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          <img
                            src={url}
                            alt="Attachment"
                            className="block max-h-[300px] max-w-full cursor-pointer rounded-lg transition-opacity duration-200 hover:opacity-90 max-md:max-h-[200px]"
                          />
                        </a>
                      ) : (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "inline-flex items-center gap-2 rounded-md px-3 py-2 text-[0.875rem] text-inherit no-underline",
                            mine
                              ? "bg-white/20 hover:bg-white/30"
                              : "bg-[#f3f4f6] hover:bg-[#e5e7eb]",
                          )}
                        >
                          📎 View Attachment
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex items-center gap-3 max-md:flex-wrap">
        <input
          type="file"
          ref={fileRef}
          onChange={pickFile}
          className="hidden"
          accept="image/*,.pdf,.doc,.docx,.txt"
        />
        {file && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-(--border-color) bg-[#f3f4f6] px-3 py-2 text-[0.875rem]">
            <span className="flex-1 truncate">📎 {file.name}</span>
            <button
              type="button"
              onClick={clearFile}
              className="cursor-pointer border-none bg-transparent p-1 text-[1rem] leading-none text-[#dc2626] transition-opacity duration-200 hover:opacity-70"
            >
              ✕
            </button>
          </div>
        )}
        <div className="flex w-full items-center gap-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Attach file"
            disabled={sending}
            className="flex cursor-pointer items-center justify-center rounded-lg border border-(--border-color) bg-white px-4 py-3.5 text-[1.25rem] text-black transition-all duration-200 hover:enabled:border-(--primary-color) hover:enabled:bg-[#f9fafb] disabled:cursor-not-allowed disabled:opacity-60 max-md:p-3.5 max-md:text-[1.125rem]"
          >
            📎
          </button>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type your message..."
            aria-label="Message input"
            disabled={sending}
            className="flex-1 rounded-lg border border-(--border-color) bg-white px-4 py-3.5 font-[inherit] text-[1rem] transition-[border-color] duration-200 focus:border-(--primary-color) focus:shadow-[0_0_0_3px_rgba(79,70,229,0.1)] focus:outline-none max-md:min-h-20 max-md:min-w-full dark:bg-[#1f2937] dark:text-[#f9fafb]"
          />
          <button
            type="submit"
            disabled={(!text.trim() && !file) || sending}
            className="flex min-w-[100px] cursor-pointer items-center justify-center gap-2 self-end rounded-md border border-transparent bg-[#667eea] px-6 py-2 text-[1rem] leading-[1.5] font-medium whitespace-nowrap text-white shadow-[0_4px_12px_rgba(102,126,234,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#5568d3] hover:shadow-[0_4px_12px_rgba(102,126,234,0.4)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[#9ca3af] disabled:opacity-60 max-md:min-h-11 max-md:w-full max-md:min-w-11 max-md:self-stretch max-md:px-4 max-md:py-3 max-md:text-[0.875rem]"
          >
            {uploading ? "Uploading..." : sending ? "Sending..." : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}
