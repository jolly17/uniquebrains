import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { trackEvent } from "@/utils/analytics";

const FORM_URL = "https://forms.gle/jm5Ud8fjJgoFuC4r5";

export default function FeedbackButton() {
  return (
    <Button
      asChild
      data-slot="feedback"
      variant="outline"
      className="fixed right-8 bottom-8 z-40 rounded-full bg-background shadow-lg max-md:static max-md:mx-4 max-md:mb-6 max-md:w-fit max-md:shadow-none"
    >
      <a
        href={FORM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share your feedback"
        onClick={() => trackEvent("feedback_click")}
        title="We'd love to hear from you!"
      >
        <MessageCircle aria-hidden="true" />
        <span>Feedback</span>
      </a>
    </Button>
  );
}
