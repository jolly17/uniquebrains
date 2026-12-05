import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";

const FORM_URL = "https://forms.gle/jm5Ud8fjJgoFuC4r5";

export default function FeedbackButton() {
  return (
    <Button
      asChild
      variant="outline"
      className={cn(
        BTN_LIP.outline,
        BTN_LIP.sm,
        "fixed right-6 bottom-6 z-[999] text-(--ink) max-md:right-4 max-md:bottom-4",
      )}
    >
      <a
        href={FORM_URL}
        data-slot="feedback"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share your feedback"
        title="We'd love to hear from you!"
      >
        Feedback
      </a>
    </Button>
  );
}
