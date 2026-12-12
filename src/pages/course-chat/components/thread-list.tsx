import { OnlineDot } from "@/components/chat/Chat";
import InfoBanner from "@/components/InfoBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { H2, ROOT } from "../constants";
import type { Thread } from "../types";
import { relativeTime } from "../utils";

export function ThreadList({
  threads,
  online,
  onOpen,
}: {
  threads: Thread[];
  online: Set<string>;
  onOpen: (studentId: string) => void;
}) {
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
              onClick={() => onOpen(t.student.id)}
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
