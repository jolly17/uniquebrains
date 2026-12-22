import admissionTickets from "@iconify-icons/fluent-emoji-flat/admission-tickets";
import locomotive from "@iconify-icons/fluent-emoji-flat/locomotive";
import { Link } from "react-router-dom";

import Emoji from "@/components/Emoji";
import { Card } from "@/components/ui/card";
import { ARTICLES } from "@/data/articles";
import { MILESTONES } from "@/data/milestones";
import { cn } from "cn";

// static peeks at each section for the home page bands, the courses one lives in LandingPage

export function AskPreview() {
  return (
    <Card variant="panel" className="flex max-w-lg flex-col gap-4 p-6">
      <strong className="text-xl">Ask a question</strong>
      <p className="min-h-24 rounded-xl border-2 border-border p-4 text-lg leading-snug text-muted-foreground">
        How did you explain the diagnosis to your child's grandparents?
      </p>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">Other parents answer. No judgment.</span>
        <Link
          to="/community"
          className="rounded-full bg-primary px-5 py-2.5 text-base font-bold text-primary-foreground no-underline"
        >
          Ask the community
        </Link>
      </div>
    </Card>
  );
}

export function ReadPreview() {
  return (
    <Card variant="panel" asChild className="max-w-xl divide-y divide-border py-2">
      <ul>
        {ARTICLES.map((a) => (
          <li key={a.path} className="flex items-start gap-4 px-6 py-4">
            <Emoji icon={a.emoji} size={40} />
            <span className="flex flex-1 flex-col gap-1">
              <Link to={a.path} className="text-lg font-bold hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center">
                {a.title}
              </Link>
              <span className="text-sm leading-snug text-muted-foreground">{a.description}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function RoadmapPreview() {
  return (
    <Card variant="panel" asChild className="max-w-sm p-5">
      <ol>
        {MILESTONES.map((m, i) => (
          <li key={m.id} className="relative flex items-center gap-3.5 py-1.5">
            {i < MILESTONES.length - 1 && (
              <span aria-hidden className="absolute top-9 left-3.5 h-6 w-0.5 bg-border" />
            )}
            <span
              className={cn(
                "relative grid size-7 shrink-0 place-items-center rounded-full text-sm font-extrabold",
                i === 0 ? "bg-care" : "bg-muted",
              )}
            >
              {m.order}
            </span>
            <Emoji icon={m.icon} size={28} />
            <Link to={m.path} className="text-lg font-bold hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center">
              {m.title}
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}

// a fixed example, real offers are only readable once signed in
export function PerksPreview() {
  return (
    <div className="relative mt-14 max-w-lg sm:mt-12">
      <Card
        variant="panel"
        className="absolute -top-14 right-0 left-4 flex items-center gap-3 px-4 pt-3 pb-9 text-sm sm:right-[-30px] sm:left-14 sm:rotate-3 calm:rotate-0 focus-mode:hidden"
      >
        <Emoji icon={locomotive} size={28} />
        <span>
          <strong>Disabled Persons Railcard</strong>, 1/3 off train tickets
        </span>
      </Card>
      <Card variant="panel" asChild className="relative flex flex-col gap-3.5 p-6">
        <article>
          <div className="flex items-center gap-3">
            <Emoji icon={admissionTickets} size={40} />
            <span className="flex flex-col">
              <strong className="text-xl">Free entry for carers</strong>
              <span className="text-sm text-muted-foreground">
                Chester Zoo, checked on chesterzoo.org
              </span>
            </span>
          </div>
          <span className="w-fit rounded-full bg-benefits px-3 py-1 text-sm font-bold">
            Free entry for one carer
          </span>
          <div className="text-sm">
            <strong>Bring one of</strong>
            <ul className="mt-1.5 list-disc pl-5 leading-relaxed text-muted-foreground">
              <li>PIP letter</li>
              <li>Disability Allowance letter</li>
              <li>Access Card with a +1 symbol</li>
            </ul>
          </div>
          <p className="text-sm leading-relaxed">
            <strong>How to claim</strong>
            <br />
            Collect the carer ticket from the Ticket Sales windows when you arrive. Bring your
            supporting documents.
          </p>
        </article>
      </Card>
    </div>
  );
}

export const PREVIEWS = {
  community: AskPreview,
  content: ReadPreview,
  care: RoadmapPreview,
  benefits: PerksPreview,
} as const;
