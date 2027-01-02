import { useQueryClient } from "@tanstack/react-query";
import sparkles from "@iconify-icons/fluent-emoji-flat/sparkles";
import wrappedGift from "@iconify-icons/fluent-emoji-flat/wrapped-gift";
import { useSearchParams } from "react-router-dom";

import { useBenefits } from "@/apis/benefits";
import { PageField } from "@/components/page/PageField";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { BENEFIT_CATEGORIES, BENEFIT_COUNTRIES } from "@/data/benefits";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { Card } from "@/components/ui/card";
import { cn } from "cn";
import { BenefitCard } from "./components/benefit-card";
import { FilterGroup } from "./components/filter-group";
import { CATEGORY_EMOJI } from "./constants";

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

  const active = (country !== "all" ? 1 : 0) + (category !== "all" ? 1 : 0);
  const filters = (
    <>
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
    </>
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
          { icon: wrappedGift, size: 220, className: "-right-10 -top-8 max-sm:opacity-25" },
          { icon: sparkles, size: 120, className: "right-64 bottom-4 max-sm:hidden" },
        ]}
      />

      <div className={cn("bg-benefits/30 transition-colors duration-500")}>
        <div className="mx-auto grid max-w-page items-start gap-10 px-6 py-12 md:px-12 lg:grid-cols-[22rem_minmax(0,1fr)] lg:py-16">
          <Card
            variant="panel"
            asChild
            className="flex flex-col gap-6 p-6 lg:sticky lg:top-[var(--site-header-clearance)]"
          >
            <aside>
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
              <div className="flex flex-col gap-6 max-lg:hidden">{filters}</div>
              <Drawer>
                <DrawerTrigger asChild>
                  <Button variant="outline" className="lg:hidden">
                    Filters{active > 0 && ` (${active})`}
                  </Button>
                </DrawerTrigger>
                <DrawerContent className="gap-6 overflow-y-auto px-6 pt-2 pb-6">
                  <DrawerTitle className="mt-2 text-lg font-bold">Filters</DrawerTitle>
                  {filters}
                </DrawerContent>
              </Drawer>
            </aside>
          </Card>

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
              <Card variant="panel" className="flex flex-col items-start gap-4 p-8">
                <h2 className="text-2xl font-bold">Couldn't load the offers</h2>
                <p className="text-lg">{getUserFriendlyMessage(error)}</p>
                <Button
                  size="pill"
                  onClick={() => {
                    queryClient.resetQueries({ queryKey: ["benefits"] });
                    refetch();
                  }}
                >
                  Try again
                </Button>
              </Card>
            ) : filtered.length === 0 ? (
              <Card variant="panel" className="flex flex-col items-start gap-4 p-8">
                <p className="text-xl">
                  {benefits.length === 0
                    ? "No offers listed yet. Check back soon!"
                    : "No offers match these filters."}
                </p>
                {benefits.length > 0 && (
                  <Button size="pill" onClick={() => setParams({}, { replace: true })}>
                    Clear filters
                  </Button>
                )}
              </Card>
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
