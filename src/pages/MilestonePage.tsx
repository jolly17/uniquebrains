import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CaretDown, X } from "@phosphor-icons/react";
import { toast } from "sonner";

import BackButton from "@/components/BackButton";
import type { Bounds, MapCenter } from "@/components/InteractiveMap";
import type { FoundLocation } from "@/components/LocationSearch";
import type { Resource } from "@/components/ResourceCard";
import ResourceListings from "@/components/ResourceListings";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { COUNTRIES } from "@/data/countries";
import { MILESTONES } from "@/data/milestones";
import { BTN_LIP, CHIP, FIELD } from "@/lib/styles";
import { supabase } from "@/lib/supabase";
import { getResourcesByMilestoneAndLocation } from "@/services/careResourceService";

const InteractiveMap = lazy(() => import("@/components/InteractiveMap"));

type FilterProps = {
  noun: string;
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
};

function FilterDropdown({ noun, label, options, selected, onChange }: FilterProps) {
  const toggle = (o: string) =>
    onChange(selected.includes(o) ? selected.filter((s) => s !== o) : [...selected, o]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="lg"
          aria-label={`Filter by ${label}. ${selected.length} ${noun} selected`}
          className={`min-w-[200px] justify-between max-md:w-full ${BTN_LIP.outline} ${BTN_LIP.lg}`}
        >
          {selected.length > 0 ? `${selected.length} ${noun} selected` : `Filter by ${label}...`}
          <CaretDown aria-hidden="true" weight="bold" size={16} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="z-[1100] max-h-[320px] w-72 overflow-y-auto p-2">
        <div className="mb-2 flex gap-2 p-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={`${BTN_LIP.outline} ${BTN_LIP.sm}`}
            onClick={() => onChange(options)}
          >
            Select All
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={`${BTN_LIP.outline} ${BTN_LIP.sm}`}
            onClick={() => onChange([])}
          >
            Clear All
          </Button>
        </div>
        {options.length === 0 && (
          <p className="m-0 p-2 text-(--muted-ink)">Nothing to filter yet</p>
        )}
        {options.map((o) => (
          <label
            key={o}
            className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 select-none hover:bg-(--surface-2)"
          >
            <Checkbox
              checked={selected.includes(o)}
              onCheckedChange={() => toggle(o)}
              aria-label={`Filter by ${o}`}
            />
            <span className="text-base text-(--ink)">{o}</span>
          </label>
        ))}
      </PopoverContent>
    </Popover>
  );
}

const uniqueValues = async (milestone: string, column: "tags" | "condition") => {
  const { data, error } = await supabase
    .from("care_resources")
    .select(column)
    .eq("milestone", milestone);
  if (error) throw error;
  return [
    ...new Set((data as Record<string, string[] | null>[]).flatMap((r) => r[column] ?? [])),
  ].sort();
};

const withCoords = (r: Resource & { lat?: number; lng?: number }) => ({
  ...r,
  coordinates: r.lat && r.lng ? { lat: r.lat, lng: r.lng } : null,
});

export default function MilestonePage() {
  const { milestone = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const info = MILESTONES.find((m) => m.id === milestone) || MILESTONES[0];

  const [country, setCountry] = useState("US");
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [availableConditions, setAvailableConditions] = useState<string[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const moveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const [mapCenter, setMapCenter] = useState<MapCenter>(() => {
    const lat = searchParams.get("lat");
    const lng = searchParams.get("lng");
    const zoom = searchParams.get("zoom");
    if (lat && lng)
      return { lat: parseFloat(lat), lng: parseFloat(lng), zoom: zoom ? parseInt(zoom) : 13 };
    return { lat: 39.8283, lng: -98.5795, zoom: 4 };
  });

  const fetchResources = async () => {
    setLoading(true);
    setError(null);
    try {
      setResources(await getResourcesByMilestoneAndLocation({ milestone, radiusMiles: 50 }));
    } catch (err) {
      console.error("Error fetching resources:", err);
      setError((err as Error).message || "Failed to load resources");
      setResources([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchInBounds = async (b: Bounds) => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("care_resources")
        .select("*")
        .eq("milestone", milestone)
        .gte("lat", b.south)
        .lte("lat", b.north)
        .gte("lng", b.west)
        .lte("lng", b.east);
      if (error) throw error;
      setResources((data ?? []).map(withCoords));
    } catch (err) {
      console.error("Error fetching resources in bounds:", err);
      setError((err as Error).message || "Failed to load resources");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!milestone) return;
    let live = true;
    getResourcesByMilestoneAndLocation({ milestone, radiusMiles: 50 })
      .then((data: Resource[]) => live && setResources(data))
      .catch((err) => {
        console.error("Error fetching resources:", err);
        if (live) setError(err.message || "Failed to load resources");
      })
      .finally(() => live && setLoading(false));
    uniqueValues(milestone, "tags")
      .then(setAvailableTags)
      .catch((err) => {
        console.error("Error fetching tags:", err);
        setAvailableTags([]);
      });
    uniqueValues(milestone, "condition")
      .then(setAvailableConditions)
      .catch((err) => {
        console.error("Error fetching conditions:", err);
        setAvailableConditions([]);
      });
    return () => {
      live = false;
    };
  }, [milestone]);

  const moveTo = (c: MapCenter) => {
    setMapCenter(c);
    const params = new URLSearchParams(searchParams);
    params.set("lat", `${c.lat}`);
    params.set("lng", `${c.lng}`);
    params.set("zoom", `${c.zoom || 13}`);
    setSearchParams(params, { replace: true });
  };

  const pickCountry = (code: string) => {
    setCountry(code);
    const c = COUNTRIES.find((c) => c.code === code);
    if (c) moveTo({ lat: c.center[0], lng: c.center[1], zoom: c.zoom });
  };

  const onMapMove = (bounds: Bounds, center: MapCenter) => {
    moveTo(center);
    clearTimeout(moveTimer.current);
    moveTimer.current = setTimeout(() => fetchInBounds(bounds), 500);
  };

  useEffect(() => {
    if (error) toast.error(error, { action: { label: "Try Again", onClick: fetchResources } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  const openResource = (id: string) => navigate(`/care/${milestone}/${id}`);

  return (
    <div>
      <div className="border-b-[1.5px] border-(--line) pb-8">
        <div>
          <BackButton to="/care" label="Back to Care Timeline" />
          <h1 className="m-0 mb-2 text-(--ink)">{info.title}</h1>
          <p className="m-0 mb-6 max-w-[70ch] text-base leading-normal text-(--muted-ink)">
            {info.description}
          </p>

          <div className="flex max-w-full items-center gap-4 max-md:flex-col max-md:items-stretch max-md:gap-3">
            <div className="relative max-w-[400px] flex-1 max-md:max-w-full">
              <Input
                type="search"
                placeholder="Search resources by name, description, or tags..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search resources"
                className={`h-12 pr-11 ${FIELD} [&::-webkit-search-cancel-button]:hidden`}
              />
              {search && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setSearch("")}
                  aria-label="Clear resource search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-(--muted-ink)"
                >
                  <X weight="bold" size={16} />
                </Button>
              )}
            </div>
            <FilterDropdown
              noun="tags"
              label="tags"
              options={availableTags}
              selected={tags}
              onChange={setTags}
            />
            <FilterDropdown
              noun="conditions"
              label="condition"
              options={availableConditions}
              selected={conditions}
              onChange={setConditions}
            />
            <ToggleGroup
              type="single"
              spacing={2}
              value={country}
              onValueChange={(v) => v && pickCountry(v)}
              aria-label="Select country"
              className="flex-wrap gap-2 pb-1 max-md:justify-center"
            >
              {COUNTRIES.map((c) => (
                <ToggleGroupItem
                  key={c.code}
                  value={c.code}
                  title={c.name}
                  aria-label={`View resources in ${c.name}`}
                  className={`${CHIP} size-12 p-0 text-[1.5rem]`}
                >
                  {c.flag}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-[1fr_400px] gap-8 max-[1400px]:grid-cols-[1fr_350px] max-lg:grid-cols-1 max-lg:gap-6">
        <div className="min-w-0 max-lg:order-2">
          <ResourceListings
            resources={resources}
            loading={loading}
            onResourceClick={openResource}
            searchQuery={search}
            selectedTags={tags}
            selectedConditions={conditions}
            hoveredResourceId={hoveredId}
            onResourceHover={setHoveredId}
            onClearFilters={() => {
              setSearch("");
              setTags([]);
              setConditions([]);
            }}
          />
        </div>

        <aside
          role="complementary"
          aria-label="Interactive map"
          className="sticky top-[100px] h-fit max-h-[calc(100vh-250px)] max-lg:relative max-lg:top-0 max-lg:order-1 max-lg:max-h-none"
        >
          <div className="h-[600px] overflow-hidden rounded-[1.25rem] max-[1400px]:h-[500px] max-lg:h-[400px] max-md:h-[70vh] max-md:min-h-[500px] max-xs:h-[60vh] max-xs:min-h-[400px]">
            <Suspense
              fallback={
                <Skeleton
                  role="status"
                  aria-live="polite"
                  className="flex size-full items-center justify-center rounded-lg"
                >
                  <p className="m-0 font-semibold text-(--muted-ink)">Loading map...</p>
                </Skeleton>
              }
            >
              <InteractiveMap
                resources={resources}
                mapCenter={mapCenter}
                onMapMove={onMapMove}
                onResourceClick={openResource}
                onLocationFound={(l: FoundLocation) =>
                  moveTo({ lat: l.lat, lng: l.lng, zoom: l.zoom || 13 })
                }
                hoveredResourceId={hoveredId}
                onMarkerHover={setHoveredId}
              />
            </Suspense>
          </div>
        </aside>
      </div>
    </div>
  );
}
