import { useEffect, useRef, useState } from "react";

import { Dialog as DialogPrimitive } from "radix-ui";

import PageHero from "@/components/PageHero";
import SEO from "@/components/SEO";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogPortal,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BENEFIT_CATEGORIES,
  BENEFIT_COUNTRIES,
  benefitImage,
  categoryLabel,
  formatChecked,
} from "@/data/benefits";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import {
  BENEFIT_DIALOG,
  BENEFIT_DISCOUNT,
  BENEFIT_EMOJI,
  BENEFIT_PIC,
  BTN_PRIMARY,
  CHIP,
  CHIP_ON,
  PANEL,
} from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getPublishedBenefits, type Benefit } from "@/services/benefitsService";

const LABEL = "m-0 mb-1 text-[0.8rem]! font-bold tracking-wide text-(--text-secondary) uppercase";
const TEXT = "m-0 text-[1rem] leading-[1.7] text-(--text-primary)";

export default function Benefits() {
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [country, setCountry] = useState("all");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let live = true;
    getPublishedBenefits()
      .then((data) => {
        if (!live) return;
        setBenefits(data);
        setError("");
      })
      .catch((err: unknown) => {
        console.error("Error fetching benefits:", err);
        if (live) setError(getUserFriendlyMessage(err as Error));
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [retry]);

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
      <div className="min-h-screen">
        <PageHero
          title="Discounts & benefits"
          subtitle="Free discounts and concessions for disabled people and carers, from travel to days out. Each offer is checked against the company's own page."
        />

        <div className="my-8 flex flex-col gap-5 max-md:mt-6">
          <label htmlFor="benefit-search" className="sr-only">
            Search offers
          </label>
          <input
            id="benefit-search"
            type="search"
            placeholder="Search by company or offer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-(--border-color) bg-(--background-light) px-5 py-3.5 text-[1rem] text-(--text-primary) focus:border-(--primary-color) focus:outline-none"
          />

          <div role="group" aria-label="Country" className="flex flex-wrap gap-3">
            {[{ code: "all", name: "All countries", flag: "🌍" }, ...BENEFIT_COUNTRIES].map((c) => (
              <button
                key={c.code}
                type="button"
                aria-pressed={country === c.code}
                onClick={() => setCountry(c.code)}
                className={cn(CHIP, country === c.code && CHIP_ON)}
              >
                {c.flag} {c.name}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Category" className="flex flex-wrap gap-3">
            {[{ value: "all", label: "All", icon: "✨" }, ...BENEFIT_CATEGORIES].map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={category === c.value}
                onClick={() => setCategory(c.value)}
                className={cn(CHIP, category === c.value && CHIP_ON)}
              >
                {c.icon} {c.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <>
            <p role="status" className="sr-only">
              Loading offers...
            </p>
            <div
              aria-hidden="true"
              className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
            >
              {Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  className={cn(PANEL, "flex flex-col gap-3 overflow-hidden p-0 max-md:p-0")}
                >
                  <Skeleton className="h-28 w-full rounded-none" />
                  <div className="flex flex-col gap-3 px-4 pb-4">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : error ? (
          <div className={cn(PANEL, "mx-auto my-8 max-w-[500px] p-12 text-center")}>
            <h2 className="mb-4 text-(--text-primary)">Couldn't load the offers</h2>
            <p className="mb-8 text-(--text-secondary)">{error}</p>
            <button type="button" onClick={() => setRetry((n) => n + 1)} className={BTN_PRIMARY}>
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-8 py-16 text-center text-(--text-secondary)">
            <p className="m-0 text-[1.125rem]">
              {benefits.length === 0
                ? "No offers listed yet. Check back soon!"
                : "No offers match these filters."}
            </p>
            {benefits.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCountry("all");
                  setCategory("all");
                  setSearch("");
                }}
                className={cn(CHIP, "mt-6")}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="mb-4 text-(--text-secondary)" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? "offer" : "offers"}
            </p>
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-6 p-0 max-md:grid-cols-1">
              {filtered.map((b) => (
                <li key={b.id} className="flex">
                  <BenefitCard benefit={b} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

function BenefitCard({ benefit: b }: { benefit: Benefit }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const image = benefitImage(b.category);
  const checked = formatChecked(b.verified_at);

  return (
    <>
      <article
        onClick={() => setOpen(true)}
        className={cn(
          PANEL,
          "flex w-full cursor-pointer flex-col gap-3 overflow-hidden p-0 transition-shadow hover:shadow-[0_6px_16px_rgba(0,0,0,0.12)] max-md:p-0",
        )}
      >
        <div
          aria-hidden="true"
          className={cn(BENEFIT_PIC, "h-28 w-full text-[3.5rem]")}
          style={image.style}
        >
          <span className={BENEFIT_EMOJI}>{image.icon}</span>
        </div>
        <div className="flex flex-1 flex-col gap-2 px-4 pb-4">
          <p className="m-0 flex flex-wrap items-center gap-2 text-[0.9rem] font-semibold text-(--text-secondary)">
            {b.company}
            <span className="rounded-full bg-[light-dark(#f3f4f6,#374151)] px-2.5 py-0.5 text-[0.75rem] font-medium">
              {categoryLabel(b.category)}
            </span>
          </p>
          <h2 className="m-0 text-[1.1rem]! leading-[1.3] font-bold text-(--text-primary)">
            {b.title}
          </h2>
          {b.discount_text && (
            <p className={cn(BENEFIT_DISCOUNT, "text-[1rem]")}>{b.discount_text}</p>
          )}
          {b.summary && (
            <p className="m-0 line-clamp-2 text-[0.95rem] leading-normal text-(--text-secondary)">
              {b.summary}
            </p>
          )}
          <button
            ref={btn}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
            className="mt-auto cursor-pointer self-start bg-transparent p-0 pt-1 font-semibold text-(--primary-color) underline underline-offset-2 hover:no-underline"
          >
            Learn more
            <span className="sr-only">
              {" "}
              about {b.company}: {b.title}
            </span>
          </button>
        </div>
      </article>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogPortal>
          <DialogOverlay className="z-[2000]" />
          <DialogPrimitive.Content
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              btn.current?.focus();
            }}
            className={BENEFIT_DIALOG}
          >
            <div
              aria-hidden="true"
              className={cn(
                BENEFIT_PIC,
                "h-36 w-full shrink-0 text-[5rem] max-sm:h-24 max-sm:text-[3.5rem]",
              )}
              style={image.style}
            >
              <span className={BENEFIT_EMOJI}>{image.icon}</span>
            </div>
            <DialogClose className="absolute top-3 right-3 flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-black/40 text-[1.5rem] leading-none text-white hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <span aria-hidden="true">×</span>
              <span className="sr-only">Close</span>
            </DialogClose>

            <DialogHeader className="shrink-0 gap-1 px-6 pt-5 text-left max-md:px-4">
              <p className="m-0 flex flex-wrap items-center gap-2 text-[0.95rem] font-semibold text-(--text-secondary)">
                {b.company}
                <span className="rounded-full bg-[light-dark(#f3f4f6,#374151)] px-2.5 py-0.5 text-[0.8rem] font-medium">
                  {categoryLabel(b.category)}
                </span>
              </p>
              <DialogTitle className="text-[1.35rem] leading-[1.35] font-bold text-(--text-primary)">
                {b.title}
              </DialogTitle>
              <DialogDescription className="sr-only">Details of this offer</DialogDescription>
            </DialogHeader>

            <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-6 pt-4 pb-6 max-md:px-4">
              {b.discount_text && (
                <p className={cn(BENEFIT_DISCOUNT, "px-4 py-3 text-[1.125rem]")}>
                  {b.discount_text}
                </p>
              )}
              {b.summary && <p className={TEXT}>{b.summary}</p>}

              {b.eligibility && (
                <div>
                  <h3 className={LABEL}>Who can get it</h3>
                  <p className={TEXT}>{b.eligibility}</p>
                </div>
              )}

              {b.proof_required?.length > 0 && (
                <div>
                  <h3 className={LABEL}>Proof accepted</h3>
                  <ul className="m-0 list-disc pl-5">
                    {b.proof_required.map((p) => (
                      <li key={p} className={TEXT}>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {b.how_to_claim && (
                <div>
                  <h3 className={LABEL}>How to claim</h3>
                  <p className={TEXT}>{b.how_to_claim}</p>
                </div>
              )}

              {b.region && (
                <div>
                  <h3 className={LABEL}>Where</h3>
                  <p className={TEXT}>{b.region}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--border-color) pt-4 dark:border-[#374151]">
                {checked && (
                  <span className="text-[0.9rem] text-(--text-secondary)">Checked {checked}</span>
                )}
                <a
                  href={b.source_url}
                  target="_blank"
                  rel="noopener"
                  className="font-semibold text-(--primary-color) underline underline-offset-2 hover:no-underline"
                >
                  View on {b.company} site
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>
    </>
  );
}
