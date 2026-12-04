import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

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
  "inline-block size-4 animate-[spin_0.6s_linear_infinite] rounded-full border-2 border-[#e0e0e0] border-t-[#4a90e2] motion-reduce:animate-none motion-reduce:border-r-[#4a90e2]";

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
    <div className="relative w-full max-w-[500px] max-md:max-w-full">
      <div className="relative mb-3 flex items-center">
        <input
          ref={inputRef}
          type="text"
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
          className="w-full rounded-lg border-2 border-[#e0e0e0] bg-white py-3 pr-10 pl-4 text-[1rem] transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-[#999] focus:border-[#4a90e2] focus:shadow-[0_0_0_3px_rgba(74,144,226,0.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a90e2] motion-reduce:transition-none max-md:py-[0.65rem] max-md:pl-[0.85rem] max-md:text-[0.95rem]"
        />
        {loading && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute right-4 flex items-center"
          >
            <span className={SPINNER} />
          </div>
        )}
        {query && !loading && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="absolute right-3 flex cursor-pointer items-center justify-center border-none bg-transparent p-1 text-[1.25rem] leading-none text-[#999] transition-colors duration-200 hover:text-[#333] focus:rounded focus:outline-2 focus:outline-offset-2 focus:outline-[#4a90e2] motion-reduce:transition-none"
          >
            ✕
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={useMyLocation}
        disabled={locating}
        aria-label="Use my current location"
        className={cn(
          "flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#4a90e2] bg-[#f0f7ff] px-4 py-3 text-[0.95rem] font-medium text-[#4a90e2] [transition:background-color_0.2s_ease,transform_0.1s_ease] focus:outline-2 focus:outline-offset-2 focus:outline-[#4a90e2] enabled:hover:-translate-y-px enabled:hover:bg-[#e3f2ff] enabled:active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none max-md:px-[0.85rem] max-md:py-[0.65rem] max-md:text-[0.9rem]",
          !showGeolocation && "hidden",
        )}
      >
        {locating ? (
          <>
            <span className={SPINNER} />
            <span>Getting location...</span>
          </>
        ) : (
          <>
            <span className="text-[1.1rem]">📍</span>
            <span>Use My Location</span>
          </>
        )}
      </button>

      {error && (
        <div
          role="alert"
          className="mt-2 rounded-md border border-[#ffcccc] bg-[#fff3f3] p-3 text-[0.9rem] leading-[1.4] text-[#d32f2f]"
        >
          {error}
        </div>
      )}

      {open && suggestions.length > 0 && (
        <ul
          ref={listRef}
          id="location-suggestions"
          role="listbox"
          className="absolute top-[calc(100%+0.5rem)] right-0 left-0 z-[1000] m-0 max-h-[300px] list-none overflow-y-auto rounded-lg border border-[#e0e0e0] bg-white p-0 shadow-[0_4px_12px_rgba(0,0,0,0.1)] max-md:max-h-[250px]"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.place_id}
              role="option"
              aria-selected={i === selected}
              onClick={() => pick(s)}
              className={cn(
                "flex cursor-pointer items-start gap-3 border-b border-[#f5f5f5] px-4 py-3 transition-colors duration-150 last:border-b-0 hover:bg-[#f0f7ff] motion-reduce:transition-none max-md:px-[0.85rem] max-md:py-[0.65rem]",
                i === selected && "bg-[#f0f7ff]",
              )}
            >
              <span className="mt-[0.1rem] shrink-0 text-[1rem]">📍</span>
              <span className="flex-1 text-[0.9rem] leading-[1.4] text-[#333] max-md:text-[0.85rem]">
                {s.display_name}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
