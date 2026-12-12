import { Link } from "react-router-dom";

import { type useQuestions } from "@/apis/community";
import { CARD, TEXT_LINK } from "@/lib/styles";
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
      {hasReplies && (
        <section className={cn(CARD, "p-5")}>
          <h2 className="mb-3 text-xl font-bold">Jump to</h2>
          <ul className="space-y-2 text-base">
            {bestId && (
              <li>
                <a href={`#reply-${bestId}`} className={TEXT_LINK}>
                  Best answer
                </a>
              </li>
            )}
            <li>
              <a href={`#reply-${latestId}`} className={TEXT_LINK}>
                Latest reply
              </a>
            </li>
          </ul>
        </section>
      )}
      {more.length > 0 && (
        <section className={cn(CARD, "p-5")}>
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
      )}
    </aside>
  );
}
