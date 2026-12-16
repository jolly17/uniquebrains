import type { FormEvent, KeyboardEvent, ReactNode, RefObject } from "react";
import { SendHorizonal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CHAT_SCROLLBAR, formatTime } from "@/lib/chat";
import { cn } from "@/lib/utils";

export function OnlineDot({ label = "Online" }: { label?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="ml-2 inline-block size-2.5 rounded-full bg-primary align-middle"
    />
  );
}

// message list fills the height, composer stays pinned under it
export function ChatPane({
  endRef,
  empty,
  children,
  composer,
}: {
  endRef: RefObject<HTMLDivElement | null>;
  empty: boolean;
  children: ReactNode;
  composer: ReactNode;
}) {
  return (
    <div className="flex h-[calc(100dvh-14rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-border bg-card md:h-150">
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto bg-muted p-4 md:p-6",
          CHAT_SCROLLBAR,
        )}
      >
        {empty ? (
          <p className="m-auto text-center text-muted-foreground italic">
            No messages yet. Start the conversation!
          </p>
        ) : (
          children
        )}
        <div ref={endRef} />
      </div>
      <div className="shrink-0 border-t border-border bg-card p-3 md:p-4">{composer}</div>
    </div>
  );
}

export function ChatMessage({
  mine,
  name,
  time,
  children,
}: {
  mine: boolean;
  name: ReactNode;
  time: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex max-w-[85%] min-w-0 animate-slide-in flex-col md:max-w-[70%]",
        mine ? "items-end self-end" : "self-start",
      )}
    >
      <div className="mb-1 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
        <span className="font-semibold">{name}</span>
        <span className="text-xs whitespace-nowrap">{formatTime(time)}</span>
      </div>
      <div
        className={cn(
          "min-w-0 rounded-xl px-4 py-3 leading-normal break-words whitespace-pre-wrap",
          mine
            ? "rounded-br-sm bg-primary text-primary-foreground"
            : "rounded-bl-sm border border-border bg-card text-card-foreground",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  sending,
  sendLabel = "Send",
  canSend,
  leading,
  above,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (e?: FormEvent) => void;
  sending: boolean;
  sendLabel?: string;
  canSend: boolean;
  leading?: ReactNode;
  above?: ReactNode;
}) {
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // phones keep Enter as a new line, the send button sends
    if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      {above}
      <div className="flex items-end gap-2">
        {leading}
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKey}
          placeholder="Type your message..."
          aria-label="Message"
          rows={1}
          enterKeyHint="send"
          disabled={sending}
          className="max-h-32 min-h-11 min-w-0 flex-1 resize-none"
        />
        <Button type="submit" disabled={!canSend || sending} className="h-11 shrink-0">
          <span className="max-sm:sr-only">{sendLabel}</span>
          <SendHorizonal className="sm:hidden" />
        </Button>
      </div>
    </form>
  );
}
