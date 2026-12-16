import { Paperclip } from "lucide-react";

import { cn } from "@/lib/utils";

const IMAGE = /\.(jpg|jpeg|png|gif|webp)$/i;

export function Attachment({ url, path, mine }: { url: string; path: string; mine: boolean }) {
  return (
    <div className="mt-2">
      {IMAGE.test(path) ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          <img
            src={url}
            alt="Attachment"
            loading="lazy"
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
  );
}
