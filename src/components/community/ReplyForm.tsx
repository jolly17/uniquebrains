import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PILL, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function ReplyForm({
  label,
  placeholder = "Write a reply...",
  submitLabel = "Post reply",
  rows = 3,
  pending,
  onSubmit,
  onCancel,
}: {
  label: string;
  placeholder?: string;
  submitLabel?: string;
  rows?: number;
  pending?: boolean;
  onSubmit: (content: string, anonymous: boolean, reset: () => void) => void;
  onCancel?: () => void;
}) {
  const [content, setContent] = useState("");
  const [anonymous, setAnonymous] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    onSubmit(content.trim(), anonymous, () => {
      setContent("");
      setAnonymous(false);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={rows}
        required
        aria-label={label}
        placeholder={placeholder}
        className="bg-card text-base md:text-base"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Label className="gap-2 text-base font-normal">
          <Checkbox checked={anonymous} onCheckedChange={(v) => setAnonymous(v === true)} />
          Post anonymously
        </Label>
        <div className="flex items-center gap-4">
          {onCancel && (
            <Button
              type="button"
              variant="link"
              className={cn(TEXT_LINK, "p-0 text-base")}
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={pending || !content.trim()} className={cn(PILL, "py-2")}>
            {pending ? "Posting..." : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
