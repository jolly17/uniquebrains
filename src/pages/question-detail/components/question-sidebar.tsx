import { Link } from "react-router-dom";

import { type useQuestions } from "@/apis/community";
import { Card } from "@/components/ui/card";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function QuestionSidebar({
  slug,
  topic,
  hasReplies,
  bestId,
  latestId,
  more,
}: {
  slug: string;
  topic?: string;
  hasReplies: boolean;
  bestId?: string;
  latestId?: string;
  more: NonNullable<ReturnType<typeof useQuestions>["data"]>["rows"];
}) {
  return (
    <aside className="space-y-6 lg:sticky lg:top-[var(--site-header-clearance)] lg:self-start">
      {hasReplies && <JumpTo bestId={bestId} latestId={latestId} className="max-lg:hidden" />}
      {more.length > 0 && (
        <Card variant="panel" asChild className="p-5">
          <section>
            <h2 className="mb-3 text-xl font-bold">More in {topic}</h2>
            <ul className="space-y-3 text-base">
              {more.map((r) => (
                <li key={r.id}>
                  <Link to={`/community/${slug}/question/${r.id}`} className={TEXT_LINK}>
                    {r.title}
                  </Link>
                  <span className="block text-muted-foreground">
                    {r.answer_count} {r.answer_count === 1 ? "reply" : "replies"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </Card>
      )}
    </aside>
  );
}

export function JumpTo({
  bestId,
  latestId,
  className,
}: {
  bestId?: string;
  latestId?: string;
  className?: string;
}) {
  return (
    <Card variant="panel" asChild className={cn("p-5", className)}>
      <section>
        <h2 className="mb-3 text-xl font-bold">Jump to</h2>
        <ul className="space-y-2 text-base">
          {bestId && (
            <li>
              <a href={`#reply-${bestId}`} className={`${TEXT_LINK} ${TAP}`}>
                Best answer
              </a>
            </li>
          )}
          <li>
            <a href={`#reply-${latestId}`} className={`${TEXT_LINK} ${TAP}`}>
              Latest reply
            </a>
          </li>
        </ul>
      </section>
    </Card>
  );
}
