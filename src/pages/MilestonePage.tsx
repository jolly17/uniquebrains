import lotus from "@iconify-icons/fluent-emoji-flat/lotus";
import sunflower from "@iconify-icons/fluent-emoji-flat/sunflower";
import { X } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { useCareResources, useCareResourcesInBounds } from "@/apis/care";
import { MultiCombobox } from "@/components/common/MultiCombobox";
import Emoji from "@/components/Emoji";
import type { Bounds, MapCenter } from "@/components/InteractiveMap";
import type { FoundLocation } from "@/components/LocationSearch";
import { PageField } from "@/components/page/PageField";
import ResourceListings from "@/components/ResourceListings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { COUNTRIES } from "@/data/countries";
import { MILESTONES } from "@/data/milestones";
import { countValues, filterLabel, filterResources } from "@/lib/careFilter";
import { section } from "@/lib/sections";
import { CHIP_PILL, HEADING } from "@/lib/styles";
import { cn } from "@/lib/utils";

const InteractiveMap = lazy(() => import("@/components/InteractiveMap"));

const FILTERS = [
  { param: "tag", label: "Services", column: "tags" },
  { param: "condition", label: "Conditions", column: "condition" },
] as const;

export default function MilestonePage() {
  const { milestone = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const info = MILESTONES.find((m) => m.id === milestone) || MILESTONES[0];

  const countryCode = params.get("country") ?? COUNTRIES[0].code;
  const country = COUNTRIES.find((c) => c.code === countryCode) ?? COUNTRIES[0];
  const search = params.get("q") ?? "";
  const picked = { tag: params.getAll("tag"), condition: params.getAll("condition") };

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [mapCenter, setMapCenter] = useState<MapCenter>(() => {
    const lat = params.get("lat");
    const lng = params.get("lng");
    const zoom = params.get("zoom");
    if (lat && lng)
      return { lat: parseFloat(lat), lng: parseFloat(lng), zoom: zoom ? parseInt(zoom) : 13 };
    return { lat: country.center[0], lng: country.center[1], zoom: country.zoom };
  });

  const list = useCareResources(info.id);
  const inBounds = useCareResourcesInBounds(info.id, bounds);
  // before the map has moved, show the picked country
  const inCountry = list.data?.filter((r) => r.country === country.code) ?? [];
  // one filtered set, so the list and the map always agree
  const resources = filterResources(
    inBounds.data ?? inCountry,
    search,
    picked.tag,
    picked.condition,
  );
  const error = list.error ?? inBounds.error;

  useEffect(() => {
    if (error) toast.error(error.message || "Failed to load resources");
  }, [error]);

  // builds on window.location, not the router's prev: two writes in one tick (or a stale
  // map handler) would otherwise drop the country
  const update = (fn: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(window.location.search);
    fn(next);
    setParams(next, { replace: true });
  };

  const setView = (p: URLSearchParams, c: MapCenter) => {
    p.set("lat", `${c.lat}`);
    p.set("lng", `${c.lng}`);
    p.set("zoom", `${c.zoom || 13}`);
  };

  const moveTo = (c: MapCenter) => {
    setMapCenter(c);
    update((p) => setView(p, c));
  };

  const pickCountry = (code: string) => {
    const c = COUNTRIES.find((c) => c.code === code);
    if (!c) return;
    const view = { lat: c.center[0], lng: c.center[1], zoom: c.zoom };
    update((p) => {
      p.set("country", code);
      p.delete("page");
      setView(p, view);
    });
    // the old country's bounds would otherwise linger until the map settles
    setBounds(null);
    setMapCenter(view);
  };

  const setPicked = (param: string, values: string[]) =>
    update((p) => {
      p.delete(param);
      p.delete("page");
      values.forEach((v) => p.append(param, v));
    });

  const clearFilters = () =>
    update((p) => {
      ["q", "tag", "condition", "page"].forEach((k) => p.delete(k));
    });

  // the query goes along so "back" lands on the same country, spot and filters
  const filtering = !!search || picked.tag.length > 0 || picked.condition.length > 0;

  const openResource = (id: string) => navigate(`/care/${info.id}/${id}?${params}`);

  return (
    <>
      <PageField
        sectionId="care"
        title="Your care journey"
        description="From diagnosis to college and beyond, navigate your care journey with our interactive roadmap. Find therapists, schools, and services that actually work."
        breadcrumbs={[
          { label: "Care journey", path: `/care?country=${country.code}` },
          { label: info.title },
        ]}
        emojis={[
          { icon: sunflower, size: 300, className: "-top-8 -right-14 hidden md:block" },
          { icon: lotus, size: 140, className: "right-80 -bottom-8 hidden lg:block" },
        ]}
      />

      <nav aria-label="Care roadmap" className={cn(section("care").field, "overflow-x-auto pb-12")}>
        <ol className="relative mx-auto grid max-w-page min-w-[780px] grid-cols-7 gap-2 px-6 md:px-12">
          <span
            aria-hidden="true"
            className="absolute inset-x-[calc(100%/14+3rem)] top-[17px] h-[3px] bg-foreground/35"
          />
          {MILESTONES.map((m) => {
            const on = m.id === info.id;
            return (
              <li key={m.id} className="flex justify-center">
                <Link
                  to={`${m.path}?country=${country.code}`}
                  aria-current={on ? "step" : undefined}
                  className="relative flex flex-col items-center gap-2.5 px-1"
                >
                  <span
                    className={cn(
                      "grid size-9 place-items-center rounded-full border-[3px] border-edge text-lg font-extrabold",
                      on ? "bg-foreground text-background" : "bg-card",
                    )}
                  >
                    {m.order}
                  </span>
                  <Emoji icon={m.icon} size={44} />
                  <span
                    className={cn(
                      "text-center text-lg font-bold",
                      on && "underline decoration-3 underline-offset-[6px]",
                    )}
                  >
                    {m.title}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      <section className="mx-auto max-w-page px-6 py-10 md:px-12 md:py-14">
        <div className="flex items-center gap-4">
          <Emoji icon={info.icon} />
          <h2 className={cn(HEADING, "min-w-0 break-words")}>{info.title}</h2>
        </div>
        <p className="mt-3 max-w-[60ch] text-xl leading-relaxed text-muted-foreground">
          {info.description}
        </p>

        <div className="mt-8 flex flex-col gap-4">
          <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-center md:gap-5">
            <div className="relative w-full md:max-w-md">
              <Input
                type="search"
                value={search}
                onChange={(e) =>
                  update((p) => {
                    p.delete("page");
                    if (e.target.value) p.set("q", e.target.value);
                    else p.delete("q");
                  })
                }
                placeholder="Search resources by name, description, or tags..."
                aria-label="Search resources"
                className="h-auto rounded-full border-2 border-border bg-card px-5 py-2.5 text-base md:text-base"
              />
            </div>
            <ToggleGroup
              type="single"
              value={country.code}
              onValueChange={(v) => v && pickCountry(v)}
              aria-label="Select country"
              className="max-w-full flex-wrap justify-start rounded-3xl bg-muted p-1"
            >
              {COUNTRIES.map((c) => (
                <ToggleGroupItem
                  key={c.code}
                  value={c.code}
                  aria-label={`View resources in ${c.name}`}
                  className={cn(CHIP_PILL, "border-0 px-3 py-1.5 text-sm sm:px-4 sm:text-base")}
                >
                  {c.flag} {c.name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {FILTERS.map(({ param, label, column }) => {
              const options = countValues(inCountry, column).map(([value, count]) => ({
                value,
                count,
                label: filterLabel(value),
              }));
              return options.length ? (
                <MultiCombobox
                  key={param}
                  label={label}
                  options={options}
                  value={picked[param]}
                  onValueChange={(v) => setPicked(param, v)}
                />
              ) : null;
            })}
            {FILTERS.flatMap(({ param }) =>
              picked[param].map((v) => (
                <Button
                  key={v}
                  type="button"
                  variant="secondary"
                  aria-label={`Remove filter ${v}`}
                  onClick={() =>
                    setPicked(
                      param,
                      picked[param].filter((x) => x !== v),
                    )
                  }
                  className="h-auto rounded-full py-1.5 text-base whitespace-normal"
                >
                  {filterLabel(v)}
                  <X aria-hidden="true" />
                </Button>
              )),
            )}
            {filtering && (
              <Button type="button" onClick={clearFilters} variant="link" className="text-base">
                Clear filters
              </Button>
            )}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:gap-10">
          <ResourceListings
            resources={resources}
            loading={list.isLoading && !inBounds.data}
            icon={info.icon}
            onResourceClick={openResource}
            filtering={filtering}
            hoveredResourceId={hoveredId}
            onResourceHover={setHoveredId}
            onClearFilters={clearFilters}
            page={Math.max(1, Number(params.get("page")) || 1)}
            onPageChange={(n) => update((p) => p.set("page", `${n}`))}
            pageHref={(n) => {
              const next = new URLSearchParams(params);
              next.set("page", `${n}`);
              return `?${next}`;
            }}
          />

          <aside
            aria-label="Interactive map"
            className="h-[520px] min-w-0 max-lg:order-first lg:sticky lg:top-[var(--site-header-clearance)] lg:h-[min(720px,calc(100dvh-var(--site-header-clearance)-1rem))]"
          >
            <Suspense
              fallback={
                <>
                  <p role="status" className="sr-only">
                    Loading map...
                  </p>
                  <Skeleton aria-hidden="true" className="size-full rounded-2xl" />
                </>
              }
            >
              <InteractiveMap
                resources={resources}
                mapCenter={mapCenter}
                onMapMove={(b, c) => {
                  moveTo(c);
                  setBounds(b);
                }}
                onResourceClick={openResource}
                onLocationFound={(l: FoundLocation) =>
                  moveTo({ lat: l.lat, lng: l.lng, zoom: l.zoom || 13 })
                }
                hoveredResourceId={hoveredId}
                onMarkerHover={setHoveredId}
              />
            </Suspense>
          </aside>
        </div>
      </section>
    </>
  );
}
