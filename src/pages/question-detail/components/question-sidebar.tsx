import { Link } from "react-router-dom";

import { type useQuestions } from "@/apis/community";
import { Card } from "@/components/ui/card";
import { cn } from "cn";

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
            <ul className="space-y-1 text-base">
              {more.map((r) => (
                <li key={r.id}>
                  <Link
                    to={`/community/${slug}/question/${r.id}`}
                    className="-mx-2.5 block rounded-xl px-2.5 py-2 no-underline transition-colors hover:bg-muted"
                  >
                    <span className="block leading-snug font-semibold text-foreground">
                      {r.title}
                    </span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">
                      {r.answer_count} {r.answer_count === 1 ? "reply" : "replies"}
                    </span>
                  </Link>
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
        <ul className="space-y-1 text-base">
          {bestId && (
            <li>
              <a
                href={`#reply-${bestId}`}
                className="-mx-2.5 block rounded-xl px-2.5 py-1.5 font-semibold no-underline transition-colors hover:bg-muted"
              >
                Best answer
              </a>
            </li>
          )}
          <li>
            <a
              href={`#reply-${latestId}`}
              className="-mx-2.5 block rounded-xl px-2.5 py-1.5 font-semibold no-underline transition-colors hover:bg-muted"
            >
              Latest reply
            </a>
          </li>
        </ul>
      </section>
    </Card>
  );
}
