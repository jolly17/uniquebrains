import { BadgeCheck } from "lucide-react";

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
    <Badge className={cn("gap-1 bg-content px-2.5 py-0.5 text-sm text-foreground", className)}>
      <BadgeCheck aria-hidden="true" />
      Verified professional{title ? `, ${title}` : ""}
    </Badge>
  );
}
