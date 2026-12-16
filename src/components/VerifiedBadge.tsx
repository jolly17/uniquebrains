import { BadgeCheck } from "lucide-react";
import { TAP } from "@/lib/styles";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const ADVICE_DISCLAIMER = "General information, not medical advice or a diagnosis.";

// the title is the profession they were approved with, like "Speech-Language Pathologist"
export default function VerifiedBadge({
  title,
  className,
}: {
  title?: string | null;
  className?: string;
}) {
  return (
    <Badge
      title="Checked by UniqueBrains. Not an endorsement."
      className={cn("h-auto max-w-full shrink gap-1 rounded-2xl bg-content px-2.5 py-0.5 text-sm whitespace-normal text-foreground", className)}
    >
      <BadgeCheck aria-hidden="true" />
      Verified professional{title ? `, ${title}` : ""}
    </Badge>
  );
}

export const VerificationLink = ({ className }: { className?: string }) => (
  <Link to="/verification" className={cn("text-base underline underline-offset-4", TAP, className)}>
    What does verified mean?
  </Link>
);
