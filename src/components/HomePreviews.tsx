import admissionTickets from "@iconify-icons/fluent-emoji-flat/admission-tickets";
import locomotive from "@iconify-icons/fluent-emoji-flat/locomotive";
import { Link } from "react-router-dom";

import { useBenefits } from "@/apis/benefits";
import Emoji from "@/components/Emoji";
import { ARTICLES } from "@/data/articles";
import { formatChecked } from "@/data/benefits";
import { MILESTONES } from "@/data/milestones";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

// static peeks at each section for the home page bands, the courses one lives in LandingPage

export function AskPreview() {
  return (
    <div className={cn(CARD, "flex max-w-lg flex-col gap-4 p-6")}>
      <strong className="text-xl">Ask a question</strong>
      <p className="min-h-24 rounded-xl border-2 border-border p-4 text-lg leading-snug text-muted-foreground">
        How did you explain the diagnosis to your child's grandparents?
      </p>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">Other parents answer. No judgment.</span>
        <Link
          to="/community"
          className="rounded-full bg-primary px-5 py-2.5 text-base font-bold text-primary-foreground"
        >
          Ask the community
        </Link>
      </div>
    </div>
  );
}

export function ReadPreview() {
  return (
    <ul className={cn(CARD, "max-w-xl divide-y divide-border py-2")}>
      {ARTICLES.map((a) => (
        <li key={a.path} className="flex items-start gap-4 px-6 py-4">
          <Emoji icon={a.emoji} size={40} />
          <span className="flex flex-1 flex-col gap-1">
            <Link to={a.path} className="text-lg font-bold hover:underline">
              {a.title}
            </Link>
            <span className="text-sm leading-snug text-muted-foreground">{a.description}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function RoadmapPreview() {
  return (
    <ol className={cn(CARD, "max-w-sm p-5")}>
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
          <Link to={m.path} className="text-lg font-bold hover:underline">
            {m.title}
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function PerksPreview() {
  const { data: offers = [] } = useBenefits();
  const travel = offers.find((o) => o.category === "travel" && o.discount_text);
  const detailed = offers.filter((o) => o.how_to_claim && o.proof_required?.length);
  const offer = detailed.find((o) => o.category === "zoos") ?? detailed[0];
  if (!offer) return null;
  const checked = formatChecked(offer.verified_at);

  return (
    <div className="relative mt-12 max-w-lg">
      {travel && (
        <div
          className={cn(
            CARD,
            "absolute -top-14 right-[-30px] left-14 flex rotate-3 items-center gap-3 px-4 pt-3 pb-9 text-sm calm:rotate-0 focus-mode:hidden",
          )}
        >
          <Emoji icon={locomotive} size={28} />
          <span className="truncate">
            <strong>{travel.company}</strong>, {travel.discount_text}
          </span>
        </div>
      )}
      <article className={cn(CARD, "relative flex flex-col gap-3.5 p-6")}>
        <div className="flex items-center gap-3">
          <Emoji icon={admissionTickets} size={40} />
          <span className="flex flex-col">
            <strong className="text-xl">{offer.title}</strong>
            <span className="text-sm text-muted-foreground">
              {offer.company}
              {checked && `, checked ${checked}`}
            </span>
          </span>
        </div>
        {offer.discount_text && (
          <span className="w-fit rounded-full bg-benefits px-3 py-1 text-sm font-bold">
            {offer.discount_text}
          </span>
        )}
        <div className="text-sm">
          <strong>Bring one of</strong>
          <ul className="mt-1.5 list-disc pl-5 leading-relaxed text-muted-foreground">
            {offer.proof_required.slice(0, 3).map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <p className="line-clamp-3 text-sm leading-relaxed">
          <strong>How to claim: </strong>
          {offer.how_to_claim}
        </p>
      </article>
    </div>
  );
}

export const PREVIEWS = {
  community: AskPreview,
  content: ReadPreview,
  care: RoadmapPreview,
  benefits: PerksPreview,
} as const;
