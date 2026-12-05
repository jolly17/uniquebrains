import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import InfoBanner from "@/components/InfoBanner";
import { useAuth } from "@/context/AuthContext";
import { CHAT_SCROLLBAR, type Message, formatTime, senderName, subscribeToChat } from "@/lib/chat";
import { Skeleton } from "@/components/ui/skeleton";
import { BTN_PRIMARY } from "@/lib/styles";
import { cn } from "@/lib/utils";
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
      alert("Failed to send message. Please try again.");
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
        <div aria-hidden="true">
          <Skeleton className="mb-6 h-9 w-72" />
          <Skeleton className="mb-6 h-14 w-full rounded-xl" />
          <div className="flex h-[600px] flex-col gap-4 rounded-xl border border-(--border-color) bg-white p-6 max-md:h-[500px] dark:bg-[#1f2937]">
            <div className="flex flex-1 flex-col gap-4">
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
              <Skeleton className="h-13 flex-1 rounded-lg" />
              <Skeleton className="h-13 w-[100px] rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full">
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8 text-center text-[#ef4444]">
          <p className="text-[18px] text-[#dc2626]">{error}</p>
          <button type="button" onClick={load} className={cn(BTN_PRIMARY, "mt-4")}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <h2 className="mb-6 text-[1.75rem] font-bold text-(--text-primary)">
        {group ? "💬 Class Chat" : "💬 Chat with Your Instructor"}
        {!group && instructor && online.has(instructor) && (
          <span className="online-indicator" title="Instructor is online">
            🟢
          </span>
        )}
      </h2>

      <InfoBanner icon>
        {group
          ? "Chat with your instructor and classmates"
          : "Private conversation - only you and your instructor can see these messages"}
      </InfoBanner>

      <div className="flex h-[600px] flex-col overflow-hidden rounded-xl border border-(--border-color) bg-white max-md:h-[500px] dark:bg-[#1f2937]">
        {/* the course chat's css used to add the inner border and gap here too */}
        <div
          className={cn(
            "mb-4 flex flex-1 flex-col gap-4 overflow-y-auto rounded-xl border border-(--border-color) bg-white p-6 dark:bg-[#1f2937]",
            CHAT_SCROLLBAR,
          )}
        >
          {messages.length > 0 ? (
            <>
              {messages.map((m) => {
                const mine = m.sender_id === user.id;
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "flex max-w-[70%] animate-slide-in flex-col max-md:max-w-[85%]",
                      mine && "items-end self-end",
                    )}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <span className="text-[0.875rem] font-semibold text-(--text-secondary)">
                        {mine ? "You" : senderName(m)}
                        {m.sender_id === instructor && " (Instructor)"}
                        {!mine && online.has(m.sender_id) && (
                          <span className="online-indicator" title="Online">
                            🟢
                          </span>
                        )}
                      </span>
                      <span className="text-[0.75rem] whitespace-nowrap text-(--text-secondary)">
                        {formatTime(m.created_at)}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "rounded-xl px-4 py-3.5 leading-[1.5] wrap-break-word whitespace-pre-wrap",
                        mine
                          ? "bg-(--primary-color) text-white"
                          : "bg-[#f3f4f6] text-(--text-primary) dark:bg-[#374151]",
                      )}
                    >
                      {m.content}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-(--text-secondary) italic">
              <p>No messages yet. Start the conversation!</p>
            </div>
          )}
        </div>

        <div className="flex gap-4 border-t border-(--border-color) bg-[#f9fafb] p-5 max-md:flex-col max-md:p-4 dark:bg-[#111827]">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Type your message..."
            rows={3}
            disabled={sending}
            className="flex-1 resize-none rounded-lg border border-(--border-color) bg-white px-4 py-3.5 font-[inherit] text-[1rem] transition-[border-color] duration-200 focus:border-(--primary-color) focus:shadow-[0_0_0_3px_rgba(79,70,229,0.1)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#f3f4f6] max-md:min-h-20 dark:bg-[#1f2937] dark:text-[#f9fafb]"
          />
          <button
            type="button"
            onClick={() => send()}
            disabled={!text.trim() || sending}
            className={cn(
              BTN_PRIMARY,
              "min-w-[100px] self-end whitespace-nowrap disabled:cursor-not-allowed disabled:bg-[#9ca3af] disabled:opacity-60 max-md:self-stretch",
            )}
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}
