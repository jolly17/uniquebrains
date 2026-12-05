import {
  ChatContainer,
  ConversationHeader,
  Message,
  MessageInput,
  MessageList,
  MessageSeparator,
} from "@chatscope/chat-ui-kit-react";
import { PaperclipIcon, XIcon } from "lucide-react";
import { Fragment, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { type Message as Msg, formatTime } from "@/lib/chat";

const IMAGE = /\.(jpg|jpeg|png|gif|webp)$/i;
const FIVE_MIN = 5 * 60_000;

export type ChatPaneProps = {
  messages: Msg[];
  meId: string;
  loading: boolean;
  nameFor: (m: Msg, mine: boolean) => string;
  title: string;
  info?: string;
  onBack?: () => void;
  backLabel?: string;
  emptyText?: string;
  onSend: (text: string, file: File | null) => Promise<boolean>;
  sending: boolean;
  uploading?: boolean;
  attachments?: Record<string, string>;
};

function dayLabel(ts: string) {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Today";
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

export default function ChatPane({
  messages,
  meId,
  loading,
  nameFor,
  title,
  info,
  onBack,
  backLabel = "Back to Messages",
  emptyText = "No messages yet. Start the conversation!",
  onSend,
  sending,
  uploading,
  attachments,
}: ChatPaneProps) {
  const [draft, setDraft] = useState("");
  const [plain, setPlain] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const allowAttach = !!attachments;

  const clearFile = () => {
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }
    setFile(f);
  };

  const submit = async (text: string) => {
    if ((!text.trim() && !file) || sending) return;
    if (await onSend(text, file)) {
      setDraft("");
      setPlain("");
      clearFile();
    }
  };

  const items = messages.map((m, i) => {
    const prev = messages[i - 1];
    const next = messages[i + 1];
    const t = +new Date(m.created_at);
    const sameDay = (a?: Msg) =>
      !!a && new Date(a.created_at).toDateString() === new Date(m.created_at).toDateString();
    const joins = (a?: Msg) =>
      !!a &&
      a.sender_id === m.sender_id &&
      sameDay(a) &&
      Math.abs(t - +new Date(a.created_at)) < FIVE_MIN;
    const withPrev = joins(prev);
    const withNext = !!next && joins(next) && next.sender_id === m.sender_id;
    const position = withPrev ? (withNext ? "normal" : "last") : withNext ? "first" : "single";
    return { m, position, newDay: !sameDay(prev), head: !withPrev, foot: !withNext } as const;
  });

  return (
    <div className="chat-pane">
      <input
        type="file"
        ref={fileRef}
        onChange={pick}
        className="hidden"
        accept="image/*,.pdf,.doc,.docx,.txt"
      />
      <ChatContainer>
        <ConversationHeader>
          {onBack && (
            <ConversationHeader.Back onClick={onBack} title={backLabel} aria-label={backLabel} />
          )}
          <ConversationHeader.Content userName={title} info={info} />
        </ConversationHeader>
        <MessageList loading={loading} scrollBehavior="smooth">
          {items.length === 0 && (
            <MessageList.Content className="chat-empty">
              {loading ? "Loading chat..." : emptyText}
            </MessageList.Content>
          )}
          {items.map(({ m, position, newDay, head, foot }) => {
            const mine = m.sender_id === meId;
            const url = m.attachment_url ? attachments?.[m.attachment_url] : undefined;
            return (
              <Fragment key={m.id}>
                {newDay && <MessageSeparator content={dayLabel(m.created_at)} />}
                <Message
                  model={{ direction: mine ? "outgoing" : "incoming", position, type: "custom" }}
                >
                  {head && !mine && <Message.Header>{nameFor(m, mine)}</Message.Header>}
                  <Message.CustomContent>
                    <span className="chat-text">{m.content}</span>
                    {url &&
                      (IMAGE.test(m.attachment_url ?? "") ? (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          <img src={url} alt="Attachment" className="chat-img" />
                        </a>
                      ) : (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="chat-file"
                        >
                          <PaperclipIcon size={16} /> View Attachment
                        </a>
                      ))}
                  </Message.CustomContent>
                  {foot && <Message.Footer>{formatTime(m.created_at)}</Message.Footer>}
                </Message>
              </Fragment>
            );
          })}
        </MessageList>
        <MessageInput
          placeholder={uploading ? "Uploading..." : "Type your message..."}
          value={draft}
          onChange={(html, _text, inner) => {
            setDraft(html);
            setPlain(inner);
          }}
          onSend={(_html, _text, inner) => submit(inner)}
          disabled={sending}
          attachButton={allowAttach}
          onAttachClick={() => fileRef.current?.click()}
          sendDisabled={!plain.trim()}
        />
      </ChatContainer>
      {file && (
        <div className="chat-chip">
          <PaperclipIcon size={16} />
          <span className="truncate">{file.name}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={cn(BTN_LIP.outline, BTN_LIP.sm)}
            disabled={sending || !!plain.trim()}
            onClick={() => submit("")}
          >
            Send file
          </Button>
          <button type="button" onClick={clearFile} aria-label="Remove file">
            <XIcon size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
