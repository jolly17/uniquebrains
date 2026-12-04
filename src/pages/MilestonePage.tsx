import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import type { Bounds, MapCenter } from "@/components/InteractiveMap";
import type { FoundLocation } from "@/components/LocationSearch";
import type { Resource } from "@/components/ResourceCard";
import ResourceListings from "@/components/ResourceListings";
import { AVAILABLE_COUNTRIES } from "@/data/dummyCareResources";
import { MILESTONES } from "@/data/milestones";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { getResourcesByMilestoneAndLocation } from "@/services/careResourceService";

const InteractiveMap = lazy(() => import("@/components/InteractiveMap"));

type Country = { code: string; name: string; flag: string; center: [number, number]; zoom: number };

const DROPDOWN = "relative min-w-[200px] max-md:w-full max-md:min-w-auto";
const DROPDOWN_BTN =
  "flex w-full cursor-pointer items-center justify-between rounded-lg border-2 border-[#e5e7eb] bg-white px-4 py-3.5 text-left text-[0.95rem] text-[color:light-dark(#000,#e5e7eb)] transition-all duration-200 hover:border-[#7c3aed] dark:border-[#374151] dark:bg-[#1f2937]";
const MENU =
  "absolute top-full right-0 left-0 z-[1100] mt-2 max-h-[300px] overflow-y-auto rounded-lg border-2 border-[#e5e7eb] bg-white p-2 shadow-[0_4px_12px_rgba(0,0,0,0.15)] dark:border-[#374151] dark:bg-[#1f2937]";
const MENU_ACTION =
  "flex-1 cursor-pointer rounded-sm border border-[#d1d5db] bg-[#f3f4f6] p-2 text-[0.85rem] font-medium text-[#374151] transition-all duration-200 hover:border-[#9ca3af] hover:bg-[#e5e7eb] active:scale-[0.98]";

type FilterProps = {
  noun: string;
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
};

function FilterDropdown({ noun, label, options, selected, onChange }: FilterProps) {
  const [open, setOpen] = useState(false);
  const toggle = (o: string) =>
    onChange(selected.includes(o) ? selected.filter((s) => s !== o) : [...selected, o]);

  return (
    <div className={DROPDOWN}>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`Filter by ${label}. ${selected.length} ${noun} selected`}
        className={DROPDOWN_BTN}
      >
        {selected.length > 0 ? `${selected.length} ${noun} selected` : `Filter by ${label}...`}
        <span aria-hidden="true" className="text-[0.75rem] text-[#6b7280]">
          {open ? "▲" : "▼"}
        </span>
      </button>

      {open && (
        <div className={MENU}>
          <div className="mb-2 flex gap-2 border-b border-[color:light-dark(#e5e7eb,#374151)] p-2">
            <button type="button" onClick={() => onChange(options)} className={MENU_ACTION}>
              Select All
            </button>
            <button type="button" onClick={() => onChange([])} className={MENU_ACTION}>
              Clear All
            </button>
          </div>
          {options.map((o) => (
            <label
              key={o}
              className="mb-0 flex cursor-pointer items-center gap-2 rounded-sm p-2 transition-colors duration-200 select-none hover:bg-[#f9fafb] dark:hover:bg-[#374151]"
            >
              <input
                type="checkbox"
                checked={selected.includes(o)}
                onChange={() => toggle(o)}
                aria-label={`Filter by ${o}`}
                className="size-4 cursor-pointer"
              />
              <span className="text-[0.9rem] text-[color:light-dark(#374151,#e5e7eb)]">{o}</span>
            </label>
          ))}
        </div>
      )}
    </div>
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
    const c = (AVAILABLE_COUNTRIES as Country[]).find((c) => c.code === code);
    if (c) moveTo({ lat: c.center[0], lng: c.center[1], zoom: c.zoom });
  };

  const onMapMove = (bounds: Bounds, center: MapCenter) => {
    moveTo(center);
    clearTimeout(moveTimer.current);
    moveTimer.current = setTimeout(() => fetchInBounds(bounds), 500);
  };

  const openResource = (id: string) => navigate(`/care/${milestone}/${id}`);

  return (
    <div className="min-h-screen bg-[color:light-dark(#f9fafb,#111827)]">
      <div className="border-b border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:border-[#374151] dark:bg-[#1f2937]">
        <div className="mx-auto max-w-[1800px] p-8 max-md:px-4 max-md:py-6 max-xs:p-4">
          <BackButton to="/care" label="Back to Care Timeline" variant="filled" />
          <h1 className="m-0 mb-2 text-[2rem] font-bold text-[color:light-dark(#1f2937,#f9fafb)] max-md:text-[1.75rem]!">
            {info.title}
          </h1>
          <p className="m-0 mb-6 text-[1rem] leading-[1.5] text-[color:light-dark(#6b7280,#9ca3af)] max-md:text-[0.9rem] max-xs:mb-4 max-xs:text-[0.85rem]">
            {info.description}
          </p>

          <div className="flex max-w-full items-center gap-4 max-md:flex-col max-md:items-stretch max-md:gap-3">
            <div className="relative max-w-[400px] flex-1 max-md:max-w-full">
              <input
                type="text"
                placeholder="Search resources by name, description, or tags..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search resources"
                className="w-full rounded-lg border-2 border-[#e5e7eb] bg-white py-3.5 pr-10 pl-4 text-[0.95rem] transition-all duration-200 placeholder:text-[#9ca3af] focus:border-[#7c3aed] focus:shadow-[0_0_0_3px_rgba(124,58,237,0.1)] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear resource search"
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer border-none bg-transparent p-1 text-[1.25rem] leading-none text-[#6b7280] transition-colors duration-200 hover:text-[#374151] focus:rounded focus:outline-2 focus:outline-offset-2 focus:outline-[#7c3aed]"
                >
                  ✕
                </button>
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
            <div
              role="group"
              aria-label="Select country"
              className="flex flex-wrap gap-2 max-md:justify-center max-xs:gap-1"
            >
              {(AVAILABLE_COUNTRIES as Country[]).map((c) => (
                <button
                  key={c.code}
                  onClick={() => pickCountry(c.code)}
                  title={c.name}
                  aria-label={`View resources in ${c.name}`}
                  aria-pressed={country === c.code}
                  className={cn(
                    "cursor-pointer rounded-lg border-2 border-[#e5e7eb] bg-white p-2 text-[1.5rem] leading-none transition-all duration-200 hover:scale-110 hover:border-[#7c3aed] focus:outline-2 focus:outline-offset-2 focus:outline-[#7c3aed] max-md:p-[0.4rem] max-md:text-[1.25rem] max-xs:p-[0.35rem] max-xs:text-[1.1rem]",
                    country === c.code && "border-[#7c3aed] bg-[#f2efff]",
                  )}
                >
                  {c.flag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid min-h-[calc(100vh-200px)] max-w-[1800px] grid-cols-[1fr_400px] gap-8 p-8 max-[1400px]:grid-cols-[1fr_350px] max-lg:grid-cols-1 max-lg:gap-6 max-md:gap-4 max-md:p-4">
        <div className="min-w-0 max-lg:order-2">
          <ResourceListings
            resources={resources}
            loading={loading}
            milestoneInfo={info}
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
          className="sticky top-[100px] h-fit max-h-[calc(100vh-250px)] rounded-xl bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.1)] max-lg:relative max-lg:top-0 max-lg:order-1 max-lg:max-h-none max-md:p-4 dark:bg-[#1f2937]"
        >
          <div className="h-[600px] overflow-hidden rounded-lg shadow-[0_2px_8px_rgba(0,0,0,0.1)] max-[1400px]:h-[500px] max-lg:h-[400px] max-md:h-[70vh] max-md:min-h-[500px] max-xs:h-[60vh] max-xs:min-h-[400px]">
            <Suspense
              fallback={
                <div
                  role="status"
                  aria-live="polite"
                  className="flex size-full items-center justify-center rounded-lg bg-linear-135 from-[#f3f4f6] to-[#e5e7eb]"
                >
                  <div className="text-center text-[#6b7280]">
                    <div className="mx-auto mb-4 size-12 animate-spin rounded-full border-4 border-[#e5e7eb] border-t-[#7c3aed]" />
                    <p className="m-0 text-[0.95rem] font-medium">Loading map...</p>
                  </div>
                </div>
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

      {error && (
        <div
          role="alert"
          className="fixed right-8 bottom-8 z-[1000] max-w-[400px] rounded-lg border-2 border-[#ef4444] bg-[#fee2e2] px-6 py-4 text-center text-(length:--font-size-lg) shadow-[0_4px_12px_rgba(0,0,0,0.15)] max-md:right-4 max-md:bottom-4 max-md:left-4 max-md:max-w-none"
        >
          <p className="m-0 mb-3 font-medium text-[#991b1b]">⚠️ {error}</p>
          <button
            onClick={fetchResources}
            className="cursor-pointer rounded-md border-none bg-[#ef4444] px-4 py-2 font-medium text-white transition-colors duration-200 hover:bg-[#dc2626]"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}
