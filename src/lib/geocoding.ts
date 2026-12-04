// address -> coordinates. nominatim (free) by default, google or mapbox if configured
const NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org";
const GEOCODING_SERVICE = import.meta.env.VITE_GEOCODING_SERVICE || "nominatim";
const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_GEOCODING_API_KEY;
const MAPBOX_API_KEY = import.meta.env.VITE_MAPBOX_API_KEY;
const NOMINATIM_HEADERS = { "User-Agent": "UniqueBrains Care Roadmap (contact@uniquebrains.com)" };

export type Coords = { lat: number; lng: number };

const geocodeCache = new Map<string, Coords>();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// nominatim allows 1 request a second
let lastNominatimRequestTime = 0;
async function enforceNominatimRateLimit() {
  const elapsed = Date.now() - lastNominatimRequestTime;
  if (elapsed < 1100) await sleep(1100 - elapsed);
  lastNominatimRequestTime = Date.now();
}

const ADDRESSY = /(\d|Rd|Road|Main|Cross|Layout|Nagar|Street|St|Block|Phase|Sector)/i;

// strips business names, landmarks, floors, shop numbers and other noise nominatim chokes on
export function cleanAddressForGeocoding(raw?: string | null) {
  if (!raw) return "";
  let addr = raw;

  // distances like "(1,737.93 km)" and plus codes like "WF2W+2VM"
  addr = addr.replace(/\([\d,]+\.?\d*\s*km\)/gi, "");
  addr = addr.replace(/\b[A-Z0-9]{4}\+[A-Z0-9]{2,3}\b,?\s*/gi, "");

  // "RUDH Hearing and Speech Clinic - Aanand Tower, No54, ..." -> keep the part after the dash,
  // but only when the part before doesn't look like an address itself
  if (addr.includes(" - ")) {
    const [before, ...rest] = addr.split(" - ");
    const after = rest.join(" - ").trim();
    const beforeLooksLikeAddress =
      /(\bRd\b|\bRoad\b|\bMain\b|\bCross\b|\bLayout\b|\bNagar\b|\bStreet\b|\bBlock\b|\bPhase\b|\bSector\b|\b\d{6}\b)/i.test(
        before.trim(),
      );
    if (!beforeLooksLikeAddress && after && ADDRESSY.test(after) && after.length > 10) addr = after;
  }

  // "Aruna Chetana (Malleswaram) Bengaluru : 14th A Cross Road, ..."
  if (addr.includes(": ")) {
    const after = addr.split(": ").slice(1).join(": ").trim();
    if (after && ADDRESSY.test(after)) addr = after;
  }

  // "Navrang Speech & Hearing Clinic-Shop No 8, ..."
  const business = addr.match(
    /^([A-Za-z\s&.'()]+(?:Clinic|Hospital|Centre|Center|School|Foundation|Trust|Academy|Institute|Therapy|Services|Pvt\s*Ltd))\s*[-–]\s*/i,
  );
  if (business) {
    const after = addr.slice(business[0].length);
    if (after && ADDRESSY.test(after)) addr = after;
  }

  // landmark parentheticals, then any parenthetical without a pincode
  addr = addr.replace(/\([^)]*(?:opposite|behind|near|next to|opp\.?|above|below)[^)]*\)/gi, "");
  addr = addr.replace(/\((?![^)]*\d{6})[^)]*\)/g, "");

  // landmark phrases
  addr = addr.replace(/,?\s*(?:opposite\s+to|opposite|opp\.?\s+to|opp\.?)\s+[^,]*/gi, "");
  addr = addr.replace(/,?\s*(?:near\s+to|near)\s+[^,]*/gi, "");
  addr = addr.replace(/,?\s*(?:next\s+to)\s+[^,]*/gi, "");
  addr = addr.replace(/,?\s*(?:behind|above|below|beside|adjacent\s+to)\s+[^,]*/gi, "");
  addr = addr.replace(/,?\s*(?:in\s+front\s+of)\s+[^,]*/gi, "");

  // floors
  addr = addr.replace(/,?\s*\d+(?:st|nd|rd|th)\s+(?:floor|flr)\b/gi, "");
  addr = addr.replace(
    /,?\s*(?:ground\s+floor|first\s+floor|second\s+floor|third\s+floor|fourth\s+floor|basement)\b/gi,
    "",
  );
  addr = addr.replace(/,?\s*(?:1st|2nd|3rd|4th|5th)\s+floor\b/gi, "");

  // suite/shop/flat/unit numbers
  addr = addr.replace(/,?\s*(?:Suite|STE|Ste|SUITE)\s*(?:no\.?\s*)?[A-Z0-9-]+/gi, "");
  addr = addr.replace(/,?\s*(?:Shop|Flat|Unit|Room)\s*(?:No\.?\s*)?[A-Z0-9-]+/gi, "");

  addr = addr.replace(/,?\s*(?:Pincode|Pin)\s*[-–:]\s*/gi, ", ");
  addr = addr.replace(/[–—]/g, "-");
  addr = addr.replace(/#\s*/g, "");
  addr = addr.replace(/"/g, "");
  // country gets passed separately
  addr = addr.replace(/,?\s*India\.?\s*$/i, "");
  addr = addr.replace(/\.\s*$/, "");
  addr = addr.replace(/Karn[āa]taka/gi, "Karnataka");

  let prev;
  do {
    prev = addr;
    addr = addr.replace(/,\s*,/g, ",");
  } while (addr !== prev);
  return addr
    .replace(/^\s*,\s*/, "")
    .replace(/\s*,\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

const STATES = [
  /\b(Karnataka|Karn[āa]taka)\b/i,
  /\b(Tamil\s*Nadu)\b/i,
  /\b(Kerala)\b/i,
  /\b(Andhra\s*Pradesh)\b/i,
  /\b(Telangana)\b/i,
  /\b(Maharashtra)\b/i,
  /\b(Delhi|New\s*Delhi)\b/i,
  /\b(Uttar\s*Pradesh)\b/i,
  /\b(West\s*Bengal)\b/i,
  /\b(Gujarat)\b/i,
  /\b(Rajasthan)\b/i,
  /\b(Madhya\s*Pradesh)\b/i,
  /\b(Punjab)\b/i,
  /\b(Haryana)\b/i,
  /\b(Bihar)\b/i,
  /\b(Odisha|Orissa)\b/i,
  /\b(Goa)\b/i,
];

const CITIES = [
  /\b(Bengaluru|Bangalore|Bangaluru|Bangalor)\b/i,
  /\b(Mumbai|Bombay)\b/i,
  /\b(Chennai|Madras)\b/i,
  /\b(Hyderabad)\b/i,
  /\b(Pune|Poona)\b/i,
  /\b(Kolkata|Calcutta)\b/i,
  /\b(Delhi|New\s*Delhi)\b/i,
  /\b(Ahmedabad)\b/i,
  /\b(Jaipur)\b/i,
  /\b(Lucknow)\b/i,
  /\b(Kochi|Cochin)\b/i,
  /\b(Thiruvananthapuram|Trivandrum)\b/i,
  /\b(Coimbatore)\b/i,
  /\b(Mysuru|Mysore)\b/i,
];

const CITY_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  bangaluru: "Bengaluru",
  bangalor: "Bengaluru",
  bombay: "Mumbai",
  madras: "Chennai",
  calcutta: "Kolkata",
  cochin: "Kochi",
  trivandrum: "Thiruvananthapuram",
  poona: "Pune",
  mysore: "Mysuru",
};

// pulls city, state and pincode out of a full indian address
export function extractAddressComponents(address?: string | null) {
  const result = { city: "", state: "", zipCode: "" };
  if (!address) return result;

  result.zipCode = address.match(/\b(\d{6})\b/)?.[1] ?? "";

  const state = STATES.map((p) => address.match(p)).find(Boolean);
  if (state) result.state = state[1].replace(/[āa]/gi, "a");

  const city = CITIES.map((p) => address.match(p)).find(Boolean);
  if (city) result.city = CITY_ALIASES[city[1].toLowerCase()] ?? city[1];

  return result;
}

// fallback queries, most specific first
function buildAddressVariants(
  cleaned: string,
  city: string,
  state: string,
  zipCode: string,
  country: string,
) {
  const join = (...parts: string[]) => parts.filter(Boolean).join(", ");
  const variants: string[] = [];

  const full = join(cleaned, city, state, zipCode, country);
  if (full) variants.push(full);

  if (cleaned) {
    // drop the first segment, usually a building name
    const segments = cleaned
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length > 2)
      variants.push(join(segments.slice(1).join(", "), city, state, zipCode, country));

    const road = cleaned.match(
      /(\b\d*\s*(?:[\w\s]+(?:Rd|Road|Main\s*Rd|Main\s*Road|Cross\s*Rd|Cross\s*Road|Street|St|Avenue|Ave|Lane|Ln|Highway|Hwy|Boulevard|Blvd))\b[^,]*)/i,
    );
    if (road) variants.push(join(road[1].trim(), city, state, zipCode, country));

    const areas = [
      /\b([\w\s]+(?:Layout|Nagar|Colony|Extension|Extn|Puram|Pura|Palya|Halli|Gudi|Pet|Wadi|Bagh|Garden|Park|Block|Phase|Sector|Stage|Ward))\b/i,
      /\b((?:HSR|BTM|HBR|HAL|HRBR|AECS|BEML|NGEF|JP|J\.?\s*P\.?)\s*(?:Layout|Nagar|Stage|Block|Phase|Sector)?(?:\s*\d+(?:st|nd|rd|th)?\s*(?:Stage|Block|Phase|Sector))?)\b/i,
      /\b(Indiranagar|Koramangala|Whitefield|Jayanagar|Basavanagudi|Malleswaram|Malleshwaram|Rajajinagar|Vijayanagar|Banashankari|Yelahanka|Marathahalli|Electronic\s*City|Sarjapur|Bellandur|Domlur)\b/i,
    ];
    for (const pattern of areas) {
      const match = cleaned.match(pattern);
      if (match) variants.push(join(match[1].trim(), city, state, zipCode, country));
    }
  }

  if (zipCode && city) variants.push(join(city, state, zipCode, country));
  if (zipCode && country) variants.push(`${zipCode}, ${country}`);
  if (city && state && country) variants.push(`${city}, ${state}, ${country}`);
  if (city && country) variants.push(`${city}, ${country}`);

  return [...new Set(variants)];
}

type AddressInput = {
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  country?: string | null;
};

export async function geocodeAddress(input: AddressInput): Promise<Coords | null> {
  const clean = (part?: string | null) => (part ? part.replace(/\s+/g, " ").trim() : "");
  const address = clean(input.address);
  let city = clean(input.city);
  let state = clean(input.state);
  let zipCode = clean(input.zipCode);
  const country = clean(input.country);

  // online services get placed at the most specific area we know
  if (!address || ["online", "virtual", "n/a"].includes(address.toLowerCase())) {
    const tries = [
      zipCode && country && `${zipCode}, ${country}`,
      city && country && `${city}, ${country}`,
      state && country && `${state}, ${country}`,
      country,
    ];
    for (const q of tries) {
      if (!q) continue;
      const result = await geocodeWithNominatim(q);
      if (result) return result;
    }
    console.error("Failed to geocode online service - no valid location data");
    return null;
  }

  if (!country) {
    console.error("Geocoding requires at least country");
    return null;
  }

  if (!city || !state || !zipCode) {
    const extracted = extractAddressComponents(address);
    city ||= extracted.city;
    state ||= extracted.state;
    zipCode ||= extracted.zipCode;
  }

  const normalized = cleanAddressForGeocoding(address);
  const cacheKey = [address, city, state, zipCode, country].filter(Boolean).join(", ");
  const cached = geocodeCache.get(cacheKey);
  if (cached) return cached;

  try {
    let result: Coords | null = null;
    const full = [normalized, city, state, zipCode, country].filter(Boolean).join(", ");
    if (GEOCODING_SERVICE === "google") result = await geocodeWithGoogle(full);
    else if (GEOCODING_SERVICE === "mapbox") result = await geocodeWithMapbox(full);
    else {
      // structured search copes best with messy addresses, then fall back to plain text
      if (normalized && city && country) {
        result = await geocodeWithNominatimStructured({
          street: normalized.split(",")[0]?.trim(),
          city,
          state,
          postalcode: zipCode,
          country,
        });
      }
      for (const v of buildAddressVariants(normalized, city, state, zipCode, country)) {
        if (result) break;
        result = await geocodeWithNominatim(v);
      }
    }

    if (result) geocodeCache.set(cacheKey, result);
    return result;
  } catch (error) {
    console.error("Geocoding failed:", error);
    return null;
  }
}

// one nominatim search, retrying once if we get rate limited
async function nominatimSearch(params: URLSearchParams, failure: string) {
  await enforceNominatimRateLimit();
  const url = `${NOMINATIM_BASE_URL}/search?${params}`;
  let response = await fetch(url, { headers: NOMINATIM_HEADERS });

  if (response.status === 429) {
    console.warn("Nominatim rate limited (429), waiting 2s and retrying...");
    await sleep(2000);
    lastNominatimRequestTime = Date.now();
    response = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (!response.ok) return null;
  } else if (!response.ok) {
    throw new Error(`${failure}: ${response.status}`);
  }

  const data: { lat: string; lon: string }[] = await response.json();
  if (!data.length) return null;
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
}

function geocodeWithNominatim(address: string) {
  const params = new URLSearchParams({
    q: address,
    format: "json",
    limit: "1",
    addressdetails: "1",
  });
  return nominatimSearch(params, "Nominatim API request failed");
}

function geocodeWithNominatimStructured(parts: {
  street?: string;
  city: string;
  state: string;
  postalcode: string;
  country: string;
}) {
  const params = new URLSearchParams({ format: "json", limit: "1", addressdetails: "1" });
  if (parts.street) params.set("street", parts.street);
  if (parts.city) params.set("city", parts.city);
  if (parts.state) params.set("state", parts.state);
  if (parts.postalcode) params.set("postalcode", parts.postalcode);
  if (parts.country) params.set("countrycodes", parts.country.toLowerCase());
  return nominatimSearch(params, "Nominatim structured search failed");
}

async function geocodeWithGoogle(address: string) {
  if (!GOOGLE_API_KEY) {
    throw new Error("Google API key not configured. Set VITE_GOOGLE_GEOCODING_API_KEY in .env");
  }
  const params = new URLSearchParams({ address, key: GOOGLE_API_KEY });
  const data = await (
    await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params}`)
  ).json();
  if (data.status !== "OK" || data.results.length === 0) {
    console.warn(`Google Geocoding failed: ${data.status}`);
    return null;
  }
  const { lat, lng } = data.results[0].geometry.location;
  return { lat, lng };
}

async function geocodeWithMapbox(address: string) {
  if (!MAPBOX_API_KEY) {
    throw new Error("Mapbox API key not configured. Set VITE_MAPBOX_API_KEY in .env");
  }
  const data = await (
    await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?access_token=${MAPBOX_API_KEY}`,
    )
  ).json();
  if (!data.features?.length) {
    console.warn("Mapbox Geocoding returned no results");
    return null;
  }
  const [lng, lat] = data.features[0].center;
  return { lat, lng };
}
