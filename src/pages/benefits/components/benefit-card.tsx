import wrappedGift from "@iconify-icons/fluent-emoji-flat/wrapped-gift";
import { ChevronDown } from "lucide-react";

import Emoji from "@/components/Emoji";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { categoryLabel, formatChecked } from "@/data/benefits";
import { section } from "@/lib/sections";
import { Card } from "@/components/ui/card";
import { TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { Benefit } from "@/services/benefitsService";
import { CATEGORY_EMOJI } from "../constants";

export function BenefitCard({ benefit: b }: { benefit: Benefit }) {
  const checked = formatChecked(b.verified_at);
  const domain = hostOf(b.source_url);

  return (
    <Collapsible asChild>
      <Card variant="panel" asChild className="group overflow-hidden">
        <article>
          <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-4 p-5 text-left md:gap-5 md:px-6">
            <span
              className={cn(
                "hidden size-16 shrink-0 place-items-center rounded-2xl sm:grid",
                section("benefits").field,
              )}
            >
              <Emoji icon={CATEGORY_EMOJI[b.category ?? ""] ?? wrappedGift} size={40} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-base font-semibold text-muted-foreground">
                {b.company}
                <span className="font-normal">, {categoryLabel(b.category)}</span>
              </span>
              <strong className="text-xl leading-tight md:text-2xl">{b.title}</strong>
              {b.discount_text && (
                <span className="self-start rounded-full border-2 border-edge bg-benefits px-3.5 py-1 text-base font-bold">
                  {b.discount_text}
                </span>
              )}
            </span>
            <span
              className={cn(TEXT_LINK, "flex shrink-0 items-center gap-1 self-start text-base")}
            >
              <span className="group-data-[state=open]:hidden">Details</span>
              <span className="hidden group-data-[state=open]:inline">Hide</span>
              <span className="sr-only">
                {" "}
                for {b.company}: {b.title}
              </span>
              <ChevronDown
                aria-hidden
                className="size-5 transition-transform group-data-[state=open]:rotate-180"
              />
            </span>
          </CollapsibleTrigger>

          <CollapsibleContent>
            <div className="grid gap-7 border-t border-border p-6 md:grid-cols-2">
              <div className="flex flex-col gap-5">
                {b.summary && <p className="text-lg leading-relaxed">{b.summary}</p>}
                <Detail title="Who can get it">{b.eligibility}</Detail>
                <Detail title="Where">{b.region}</Detail>
              </div>
              <div className="flex flex-col gap-5">
                {b.proof_required?.length > 0 && (
                  <Detail title="Proof to bring">
                    <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
                      {b.proof_required.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </Detail>
                )}
                <Detail title="How to claim">{b.how_to_claim}</Detail>
                <a
                  href={b.source_url}
                  target="_blank"
                  rel="noopener"
                  className={cn(TEXT_LINK, "self-start text-lg")}
                >
                  View on {b.company} site
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                {(domain || checked) && (
                  <span className="text-base text-muted-foreground">
                    {domain ? `Checked against ${domain}` : "Checked"}
                    {checked && `, ${checked}`}
                  </span>
                )}
              </div>
            </div>
          </CollapsibleContent>
        </article>
      </Card>
    </Collapsible>
  );
}

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div>
      <h3 className="mb-1.5 text-lg font-bold">{title}</h3>
      <div className="text-base leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
