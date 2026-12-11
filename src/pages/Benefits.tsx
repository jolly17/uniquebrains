import { useQueryClient } from "@tanstack/react-query";
import type { IconifyIcon } from "@iconify/react";
import castle from "@iconify-icons/fluent-emoji-flat/castle";
import clapperBoard from "@iconify-icons/fluent-emoji-flat/clapper-board";
import classicalBuilding from "@iconify-icons/fluent-emoji-flat/classical-building";
import deciduousTree from "@iconify-icons/fluent-emoji-flat/deciduous-tree";
import ferrisWheel from "@iconify-icons/fluent-emoji-flat/ferris-wheel";
import giraffe from "@iconify-icons/fluent-emoji-flat/giraffe";
import locomotive from "@iconify-icons/fluent-emoji-flat/locomotive";
import performingArts from "@iconify-icons/fluent-emoji-flat/performing-arts";
import sparkles from "@iconify-icons/fluent-emoji-flat/sparkles";
import wrappedGift from "@iconify-icons/fluent-emoji-flat/wrapped-gift";
import { ChevronDown } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { useBenefits } from "@/apis/benefits";
import Emoji from "@/components/Emoji";
import { PageField } from "@/components/page/PageField";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  BENEFIT_CATEGORIES,
  BENEFIT_COUNTRIES,
  categoryLabel,
  formatChecked,
} from "@/data/benefits";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { section } from "@/lib/sections";
import { CARD, CHIP_PILL, PILL, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { Benefit } from "@/services/benefitsService";

export default function Benefits() {
  const { data: benefits = [], isLoading, error, refetch } = useBenefits();
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();

  const country = params.get("country") ?? "all";
  const category = params.get("category") ?? "all";
  const search = params.get("q") ?? "";

  const setParam = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value && value !== "all") next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  const term = search.trim().toLowerCase();
  const filtered = benefits.filter(
    (b) =>
      (country === "all" || b.country === country) &&
      (category === "all" || b.category === category) &&
      (!term || [b.company, b.title, b.summary].some((s) => s?.toLowerCase().includes(term))),
  );

  return (
    <>
      <SEO
        title="Discounts & Benefits for Disabled People and Carers | UniqueBrains"
        description="Free carer tickets, concessions and access discounts for disabled people and carers, checked against each company's own page."
        keywords="carer tickets, disability discounts, access schemes, concessions, free carer ticket, disabled railcard, CEA card"
      />
      <PageField
        sectionId="benefits"
        title="Discounts and benefits"
        description="Free discounts and concessions for disabled people and carers, from travel to days out. Each offer is checked against the company's own page."
        emojis={[
          { icon: wrappedGift, size: 220, className: "-right-10 -top-8" },
          { icon: sparkles, size: 120, className: "right-64 bottom-4" },
        ]}
      />

      <div className={cn("bg-benefits/30 transition-colors duration-500")}>
        <div className="mx-auto grid max-w-page items-start gap-10 px-6 py-12 md:px-12 lg:grid-cols-[22rem_minmax(0,1fr)] lg:py-16">
          <aside
            className={cn(
              CARD,
              "flex flex-col gap-6 p-6 lg:sticky lg:top-[var(--site-header-clearance)]",
            )}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="benefit-search" className="text-lg font-bold">
                Search offers
              </Label>
              <Input
                id="benefit-search"
                type="search"
                placeholder="Search by company or offer..."
                value={search}
                onChange={(e) => setParam("q", e.target.value)}
                className="h-auto rounded-xl border-2 px-3.5 py-3 text-base md:text-base"
              />
            </div>
            <FilterGroup
              label="Country"
              value={country}
              onChange={(v) => setParam("country", v)}
              items={[
                { value: "all", label: "All countries" },
                ...BENEFIT_COUNTRIES.map((c) => ({
                  value: c.code,
                  label: `${c.flag} ${c.name}`,
                })),
              ]}
            />
            <FilterGroup
              label="Category"
              value={category}
              onChange={(v) => setParam("category", v)}
              items={[
                { value: "all", label: "All", icon: sparkles },
                ...BENEFIT_CATEGORIES.map((c) => ({
                  value: c.value,
                  label: c.label,
                  icon: CATEGORY_EMOJI[c.value],
                })),
              ]}
            />
          </aside>

          <div className="flex min-w-0 flex-col gap-5">
            {isLoading ? (
              <>
                <p role="status" className="sr-only">
                  Loading offers...
                </p>
                <ul aria-hidden className="m-0 flex list-none flex-col gap-5 p-0">
                  {Array.from({ length: 4 }, (_, i) => (
                    <li key={i}>
                      <Skeleton className="h-28 w-full rounded-3xl" />
                    </li>
                  ))}
                </ul>
              </>
            ) : error ? (
              <div className={cn(CARD, "flex flex-col items-start gap-4 p-8")}>
                <h2 className="text-2xl font-bold">Couldn't load the offers</h2>
                <p className="text-lg">{getUserFriendlyMessage(error)}</p>
                <Button
                  className={PILL}
                  onClick={() => {
                    queryClient.resetQueries({ queryKey: ["benefits"] });
                    refetch();
                  }}
                >
                  Try again
                </Button>
              </div>
            ) : filtered.length === 0 ? (
              <div className={cn(CARD, "flex flex-col items-start gap-4 p-8")}>
                <p className="text-xl">
                  {benefits.length === 0
                    ? "No offers listed yet. Check back soon!"
                    : "No offers match these filters."}
                </p>
                {benefits.length > 0 && (
                  <Button className={PILL} onClick={() => setParams({}, { replace: true })}>
                    Clear filters
                  </Button>
                )}
              </div>
            ) : (
              <>
                <p className="text-lg" aria-live="polite">
                  {filtered.length} {filtered.length === 1 ? "offer" : "offers"}
                </p>
                <ul className="m-0 flex list-none flex-col gap-5 p-0">
                  {filtered.map((b) => (
                    <li key={b.id}>
                      <BenefitCard benefit={b} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function FilterGroup({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string; icon?: IconifyIcon }[];
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <strong id={`filter-${label}`} className="text-lg">
        {label}
      </strong>
      <ToggleGroup
        type="single"
        aria-labelledby={`filter-${label}`}
        value={value}
        onValueChange={(v) => v && onChange(v)}
        spacing={2}
        className="flex flex-wrap justify-start gap-2"
      >
        {items.map((i) => (
          <ToggleGroupItem key={i.value} value={i.value} className={cn(CHIP_PILL, "h-auto gap-2")}>
            {i.icon && <Emoji icon={i.icon} size={20} />}
            {i.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

function BenefitCard({ benefit: b }: { benefit: Benefit }) {
  const checked = formatChecked(b.verified_at);
  const domain = hostOf(b.source_url);

  return (
    <Collapsible asChild>
      <article className={cn(CARD, "group overflow-hidden")}>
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
          <span className={cn(TEXT_LINK, "flex shrink-0 items-center gap-1 self-start text-base")}>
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

const CATEGORY_EMOJI: Record<string, IconifyIcon> = {
  travel: locomotive,
  cinema: clapperBoard,
  theatre: performingArts,
  attractions: ferrisWheel,
  zoos: giraffe,
  gardens: deciduousTree,
  museums: classicalBuilding,
  heritage: castle,
};
