import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { HEADING } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function ShareResource({ name }: { name: string }) {
  return (
    <div className="mt-12 border-t-2 border-border pt-8">
      <h3 className={cn(HEADING, "mb-4 text-2xl")}>Share this resource</h3>
      <div className="flex flex-wrap items-center gap-4">
        {[
          {
            icon: "🔗",
            title: "Copy link",
            label: "Copy link to clipboard",
            onClick: () => {
              navigator.clipboard.writeText(window.location.href);
              toast.success("Link copied");
            },
          },
          {
            icon: "✉️",
            title: "Share via email",
            label: "Share via email",
            onClick: () => {
              const subject = encodeURIComponent(`Check out ${name}`);
              const body = encodeURIComponent(
                `I found this resource that might interest you: ${window.location.href}`,
              );
              window.location.href = `mailto:?subject=${subject}&body=${body}`;
            },
          },
          {
            icon: "💬",
            title: "Share on WhatsApp",
            label: "Share on WhatsApp",
            onClick: () => {
              const text = encodeURIComponent(`Check out ${name}: ${window.location.href}`);
              window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
            },
          },
        ].map((b) => (
          <Button
            key={b.title}
            onClick={b.onClick}
            title={b.title}
            aria-label={b.label}
            variant="outline"
            size="icon"
          >
            {b.icon}
          </Button>
        ))}
      </div>
    </div>
  );
}
