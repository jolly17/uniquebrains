import type { ChangeEvent, FormEvent, RefObject } from "react";
import { Paperclip, X } from "lucide-react";

import { ChatComposer } from "@/components/chat/Chat";
import { Button } from "@/components/ui/button";

export function Composer({
  fileRef,
  file,
  onPickFile,
  onClearFile,
  text,
  onTextChange,
  onSend,
  sending,
}: {
  fileRef: RefObject<HTMLInputElement | null>;
  file: File | null;
  onPickFile: (e: ChangeEvent<HTMLInputElement>) => void;
  onClearFile: () => void;
  text: string;
  onTextChange: (text: string) => void;
  onSend: (e?: FormEvent) => void;
  sending: boolean;
}) {
  return (
    <>
      <input
        type="file"
        ref={fileRef}
        onChange={onPickFile}
        className="hidden"
        accept="image/*,.pdf,.doc,.docx,.txt"
      />
      <ChatComposer
        value={text}
        onChange={onTextChange}
        onSubmit={onSend}
        sending={sending}
        sendLabel={sending ? "Uploading..." : "Send"}
        canSend={!!text.trim() || !!file}
        above={
          file && (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-muted px-3 py-1 text-sm">
              <Paperclip className="size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <Button
                type="button"
                onClick={onClearFile}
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
  );
}
