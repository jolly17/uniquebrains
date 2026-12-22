import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Loader2, MapPin, X } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "cn";

const NOMINATIM = "https://nominatim.openstreetmap.org";
const HEADERS = { "User-Agent": "UniqueBrains Care Roadmap (contact@uniquebrains.com)" };

export type FoundLocation = { lat: number; lng: number; address: string; zoom: number };
type Suggestion = { place_id: number; lat: string; lon: string; display_name: string };

type Props = {
  onLocationFound: (location: FoundLocation) => void;
  placeholder?: string;
  showGeolocation?: boolean;
};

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
  const [selected, setSelected] = useState(-1);
  const [locating, setLocating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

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
        setSelected(-1);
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

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!listRef.current?.contains(t) && !inputRef.current?.contains(t)) {
        setOpen(false);
        setSelected(-1);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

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
    setSelected(-1);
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

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open || !suggestions.length) {
      if (e.key === "Escape") {
        setQuery("");
        setSuggestions([]);
        setOpen(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelected((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelected((i) => (i > 0 ? i - 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (suggestions[selected]) pick(suggestions[selected]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setSelected(-1);
    }
  };

  const clear = () => {
    setQuery("");
    setSuggestions([]);
    setOpen(false);
    setSelected(-1);
    setError(null);
    inputRef.current?.focus();
  };

  return (
    <div className="relative flex w-full flex-wrap items-center gap-2">
      <div className="relative flex min-w-0 flex-1 basis-48 items-center">
        <Input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length < 3) {
              setSuggestions([]);
              setOpen(false);
            }
          }}
          onKeyDown={onKeyDown}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          aria-label="Search for a location"
          aria-autocomplete="list"
          aria-controls="location-suggestions"
          aria-expanded={open}
          className="h-auto rounded-full border-2 border-edge bg-card px-4 py-2.5 pr-10 text-base md:text-base pointer-coarse:pr-12"
        />
        {loading && (
          <Loader2
            aria-hidden
            className="absolute right-4 size-4 animate-spin motion-reduce:animate-none"
          />
        )}
        {query && !loading && (
          <Button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            variant="ghost"
            size="icon"
            className="absolute right-2 size-8 text-muted-foreground hover:text-foreground pointer-coarse:right-1 pointer-coarse:size-11"
          >
            <X aria-hidden className="size-4" />
          </Button>
        )}
      </div>

      <Button
        type="button"
        onClick={useMyLocation}
        disabled={locating}
        aria-label="Use my current location"
        size="pill"
        className={cn("shrink-0", !showGeolocation && "hidden")}
      >
        {locating ? (
          <>
            <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
            <span>Getting location...</span>
          </>
        ) : (
          <>
            <MapPin aria-hidden className="size-4" />
            <span>Use My Location</span>
          </>
        )}
      </Button>

      {error && (
        <Alert
          variant="destructive"
          className="basis-full p-3 text-base leading-[1.8] font-normal text-foreground"
        >
          {error}
        </Alert>
      )}

      {open && suggestions.length > 0 && (
        <ul
          ref={listRef}
          id="location-suggestions"
          role="listbox"
          className="absolute top-[calc(100%+0.5rem)] right-0 left-0 z-[1000] m-0 max-h-72 list-none overflow-y-auto rounded-2xl border-2 border-edge bg-popover p-1 text-popover-foreground"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.place_id}
              role="option"
              aria-selected={i === selected}
              onClick={() => pick(s)}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2 hover:bg-muted",
                i === selected && "bg-muted",
              )}
            >
              <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
              <span className="flex-1 text-base leading-snug">{s.display_name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
