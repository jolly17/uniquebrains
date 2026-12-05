import { MapPin, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";

import { BTN_LIP } from "@/lib/styles";

const NOMINATIM = "https://nominatim.openstreetmap.org";
const HEADERS = { "User-Agent": "UniqueBrains Care Roadmap (contact@uniquebrains.com)" };

export type FoundLocation = { lat: number; lng: number; address: string; zoom: number };
type Suggestion = { place_id: number; lat: string; lon: string; display_name: string };

type Props = {
  onLocationFound: (location: FoundLocation) => void;
  placeholder?: string;
  showGeolocation?: boolean;
};

const SPINNER =
  "inline-block size-4 animate-[spin_0.6s_linear_infinite] rounded-full border-2 border-(--line) border-t-(--brand) motion-reduce:animate-none motion-reduce:border-r-(--brand)";

const GEO_ERRORS: Record<number, string> = {
  1: "Location access denied. Please enter an address manually.",
  2: "Unable to determine your location. Please enter an address.",
  3: "Location request timed out. Please try again or enter an address.",
};

export default function LocationSearch({
  onLocationFound,
  placeholder = "Search for a location...",
  showGeolocation = true,
}: Props) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (query.trim().length < 3) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          q: query,
          format: "json",
          limit: "5",
          addressdetails: "1",
        });
        const res = await fetch(`${NOMINATIM}/search?${params}`, { headers: HEADERS });
        if (!res.ok) throw new Error("Failed to search location");
        const data: Suggestion[] = await res.json();
        setSuggestions(data);
        setOpen(data.length > 0);
      } catch (err) {
        console.error("Location search error:", err);
        setError("Failed to search location. Please try again.");
        setSuggestions([]);
        setOpen(false);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const pick = (s: Suggestion) => {
    onLocationFound({
      lat: parseFloat(s.lat),
      lng: parseFloat(s.lon),
      address: s.display_name,
      zoom: 13,
    });
    setQuery(s.display_name);
    setOpen(false);
    setSuggestions([]);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return setError("Geolocation is not supported by your browser.");
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude: lat, longitude: lng } }) => {
        let address = "Current Location";
        try {
          const params = new URLSearchParams({
            lat: `${lat}`,
            lon: `${lng}`,
            format: "json",
            addressdetails: "1",
          });
          const res = await fetch(`${NOMINATIM}/reverse?${params}`, { headers: HEADERS });
          if (!res.ok) throw new Error("Failed to get address");
          address = (await res.json()).display_name || address;
        } catch (err) {
          console.error("Reverse geocoding error:", err);
        }
        onLocationFound({ lat, lng, address, zoom: 13 });
        setQuery(address);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setError(GEO_ERRORS[err.code] ?? "An error occurred while getting your location.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const change = (value: string) => {
    setQuery(value);
    if (value.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
    }
  };

  const clear = () => {
    setQuery("");
    setSuggestions([]);
    setOpen(false);
    setError(null);
  };

  return (
    <div className="w-full max-w-[500px] max-md:max-w-full">
      <Command shouldFilter={false} className="overflow-visible bg-transparent">
        <Popover open={open && suggestions.length > 0} onOpenChange={setOpen}>
          <PopoverAnchor asChild>
            <div className="relative rounded-xl border-[1.5px] border-(--line) bg-(--surface) [&_[data-slot=command-input-wrapper]]:h-12 [&_[data-slot=command-input-wrapper]]:border-b-0">
              <CommandInput
                placeholder={placeholder}
                value={query}
                onValueChange={change}
                onFocus={() => suggestions.length > 0 && setOpen(true)}
                aria-label="Search for a location"
                className="pr-10 text-base"
              />
              {loading && (
                <span aria-live="polite" className="pointer-events-none absolute top-4 right-4">
                  <span className={SPINNER} />
                </span>
              )}
              {query && !loading && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={clear}
                  aria-label="Clear search"
                  className="absolute top-2 right-2 text-(--muted-ink)"
                >
                  <X weight="bold" size={16} />
                </Button>
              )}
            </div>
          </PopoverAnchor>
          <PopoverContent
            align="start"
            onOpenAutoFocus={(e) => e.preventDefault()}
            className="z-[1100] w-(--radix-popover-trigger-width) p-1"
          >
            <CommandList className="max-h-[250px]">
              {suggestions.map((s) => (
                <CommandItem
                  key={s.place_id}
                  value={`${s.place_id}`}
                  onSelect={() => pick(s)}
                  className="items-start gap-3 px-3 py-2.5 text-base leading-snug"
                >
                  <MapPin
                    weight="duotone"
                    size={18}
                    className="mt-0.5 shrink-0 text-(--sec)"
                    aria-hidden
                  />
                  {s.display_name}
                </CommandItem>
              ))}
            </CommandList>
          </PopoverContent>
        </Popover>
      </Command>

      {showGeolocation && (
        <Button
          type="button"
          variant="outline"
          onClick={useMyLocation}
          disabled={locating}
          aria-label="Use my current location"
          className={`${BTN_LIP.outline} mt-3 w-full`}
        >
          {locating ? (
            <>
              <span className={SPINNER} />
              <span>Getting location...</span>
            </>
          ) : (
            <>
              <MapPin weight="duotone" size={18} aria-hidden />
              <span>Use My Location</span>
            </>
          )}
        </Button>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-xl border-[1.5px] border-(--danger) bg-(--color-danger-light) p-3 leading-snug text-(--ink)"
        >
          {error}
        </div>
      )}
    </div>
  );
}
