import { Button } from "@/components/ui/button";
import { CARD, PILL } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { BODY_P } from "../constants";
import { type Review } from "../types";
import { Section } from "./section";

export function ReviewsSection({
  reviews,
  reviewed,
  onWrite,
}: {
  reviews: Review[];
  reviewed: boolean;
  onWrite: () => void;
}) {
  return (
    <Section title={`Reviews (${reviews.length})`}>
      {reviews.length > 0 ? (
        <div className="flex flex-col gap-6">
          {reviews.map((r) => (
            <div key={r.id} className={cn(CARD, "p-6 shadow-none")}>
              <div className="mb-3 flex items-center justify-between">
                <span className="mb-1 font-semibold">{r.reviewer_name}</span>
              </div>
              <p className={BODY_P}>{r.review_text}</p>
              <span className="text-sm text-muted-foreground">
                {new Date(r.created_at).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className={BODY_P}>No reviews yet. Be the first to review this resource!</p>
      )}
      <Button onClick={onWrite} disabled={reviewed} className={cn(PILL, "mt-6")}>
        {reviewed ? "You've already reviewed this resource" : "Write a review"}
      </Button>
    </Section>
  );
}
