import { Share2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

const TARGETS = [
  { label: "Facebook", href: (u: string) => `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  {
    label: "Twitter",
    href: (u: string, t: string) => `https://twitter.com/intent/tweet?url=${u}&text=${t}`,
  },
  {
    label: "LinkedIn",
    href: (u: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
  },
  { label: "WhatsApp", href: (u: string, t: string) => `https://wa.me/?text=${t}%20${u}` },
];

export function ShareMenu({
  url,
  text,
  className,
}: {
  url: string;
  text: string;
  className?: string;
}) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };
  const item = "h-auto w-full justify-start rounded-md px-3 py-2 text-left text-base font-bold";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="link" className={cn(TEXT_LINK, "h-auto gap-1.5 p-0 text-base", className)}>
          <Share2 className="size-4" />
          Share
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-44 p-1">
        {TARGETS.map((t) => (
          <Button
            key={t.label}
            type="button"
            className={item}
            variant="ghost"
            onClick={() =>
              window.open(
                t.href(encodeURIComponent(url), encodeURIComponent(text)),
                "_blank",
                "width=600,height=400",
              )
            }
          >
            {t.label}
          </Button>
        ))}
        <Button type="button" className={item} variant="ghost" onClick={copy}>
          Copy link
        </Button>
      </PopoverContent>
    </Popover>
  );
}
