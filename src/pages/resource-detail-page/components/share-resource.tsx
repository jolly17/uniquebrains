import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { HEADING } from "@/lib/styles";
import { cn } from "cn";
import { canNativeShare, nativeShare } from "@/lib/share";
import { trackEvent } from "@/utils/analytics";

export function ShareResource({ name }: { name: string }) {
  const track = (method: string) => trackEvent("share", { content_type: "resource", method });
  if (canNativeShare()) {
    return (
      <div className="mt-12 border-t-2 border-border pt-8">
        <Button
          variant="outline"
          onClick={() => (track("native"), nativeShare({ title: name, url: window.location.href }))}
        >
          Share this resource
        </Button>
      </div>
    );
  }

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
              track("copy_link");
              navigator.clipboard.writeText(window.location.href);
              toast.success("Link copied");
            },
          },
          {
            icon: "✉️",
            title: "Share via email",
            label: "Share via email",
            onClick: () => {
              track("email");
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
              track("whatsapp");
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
            className="w-auto gap-2 px-3 sm:size-10 sm:px-0"
          >
            <span aria-hidden>{b.icon}</span>
            <span className="sm:sr-only">{b.title}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
