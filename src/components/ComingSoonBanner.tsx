import { Clock3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useDonationLink } from "@/hooks/useDonationLink";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

export default function ComingSoonBanner({
  featureName = "this feature",
}: {
  featureName?: string;
}) {
  const donationLink = useDonationLink();

  return (
    <div className={cn(CARD, "my-8 flex items-start gap-5 p-5 max-md:flex-col md:p-6")}>
      <Clock3 aria-hidden="true" className="mt-1 size-7 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <h3 className="mb-2 text-xl font-semibold">Coming soon</h3>
        <p className="mb-4 leading-relaxed text-muted-foreground">
          We're actively developing {featureName}. Your support helps us build these features faster
          and keep UniqueBrains free for everyone.
        </p>
        <Button asChild variant="outline">
          <a href={donationLink} target="_blank" rel="noopener noreferrer">
            Support development
          </a>
        </Button>
      </div>
    </div>
  );
}
