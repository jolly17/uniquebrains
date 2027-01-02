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
      className="fixed right-8 bottom-8 z-40 lg:max-2xl:right-4 lg:max-2xl:size-11 lg:max-2xl:p-0 rounded-full bg-background shadow-lg max-lg:static max-lg:mx-4 max-lg:mb-6 max-lg:w-fit max-lg:shadow-none"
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
        <span className="lg:max-2xl:sr-only">Feedback</span>
      </a>
    </Button>
  );
}
