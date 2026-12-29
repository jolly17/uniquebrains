import { handleSupabaseError } from "@/lib/errorHandler";
import { geocodeAddress } from "@/lib/geocoding";
import { supabase } from "@/lib/supabase";

const rad = (deg: number) => (deg * Math.PI) / 180;

// haversine distance in miles
function distanceMiles(lat1: number, lon1: number, lat2: number, lon2: number) {
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 3959 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const PAGE = 1000;

// the api caps a response at 1000 rows. the first page says how many there are, the rest go in parallel
async function allRows<T, E>(
  query: () => {
    range: (
      from: number,
      to: number,
    ) => PromiseLike<{ data: T[] | null; error: E; count: number | null }>;
  },
) {
  const page = (n: number) => query().range(n * PAGE, (n + 1) * PAGE - 1);
  const first = await page(0);
  const more = Math.max(0, Math.ceil((first.count ?? 0) / PAGE) - 1);
  const results = [
    first,
    ...(await Promise.all(Array.from({ length: more }, (_, i) => page(i + 1)))),
  ];
  return {
    data: results.flatMap((r) => r.data ?? []),
    error: results.find((r) => r.error)?.error ?? null,
  };
}

// only what the list and map read, select * made thousands of rows very heavy
const LIST_COLUMNS =
  "id, name, description, address, country, condition, tags, rating, review_count, verified, website, lat, lng, radius_m";

type ResourceQuery = {
  milestone: string;
  latitude?: number;
  longitude?: number;
  radiusMiles?: number;
  tags?: string[];
  verifiedOnly?: boolean;
};

// filtering by distance happens client side, the rpc had type matching issues
export async function getResourcesByMilestoneAndLocation({
  milestone,
  latitude,
  longitude,
  radiusMiles = 50,
  tags = [],
  verifiedOnly = false,
}: ResourceQuery) {
  if (!milestone) throw new Error("Milestone is required");

  const { data, error } = await allRows(() => {
    let query = supabase
      .from("care_resources")
      .select(LIST_COLUMNS, { count: "exact" })
      .eq("milestone", milestone);
    if (tags.length) query = query.contains("tags", tags);
    if (verifiedOnly) query = query.eq("verified", true);
    return query.order("name", { ascending: true }).order("id");
  });
  if (error) {
    throw handleSupabaseError(error, {
      operation: "getResourcesByMilestoneAndLocation",
      table: "care_resources",
    });
  }

  let resources = (data || []).map((r) => ({
    ...r,
    coordinates: r.lat != null && r.lng != null ? { lat: r.lat, lng: r.lng } : null,
    distance: undefined as number | undefined,
  }));

  if (latitude != null && longitude != null) {
    resources = resources.filter((r) => {
      if (!r.coordinates) return false;
      r.distance = distanceMiles(latitude, longitude, r.coordinates.lat, r.coordinates.lng);
      return r.distance <= radiusMiles;
    });
    resources.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }
  return resources;
}

export async function getResourceById(resourceId: string) {
  const { data, error } = await supabase
    .from("care_resources")
    .select("*")
    .eq("id", resourceId)
    .single();
  if (error) throw error;
  return data;
}

export async function getResourceReviews(resourceId: string) {
  const { data, error } = await supabase
    .from("care_reviews")
    // user_id isn't readable, so no "*"
    .select("id, reviewer_name, rating, review_text, reply, reply_at, created_at")
    .eq("resource_id", resourceId)
    .eq("is_approved", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function hasReviewed(resourceId: string) {
  const { count, error } = await supabase
    .rpc("my_care_reviews", {}, { count: "exact", head: true })
    .eq("resource_id", resourceId);
  if (error) throw error;
  return !!count;
}

type NewReview = {
  resource_id: string;
  user_id: string;
  reviewer_name: string;
  rating: number;
  review_text: string;
};

export async function createResourceReview(review: NewReview) {
  const { error } = await supabase.from("care_reviews").insert({ ...review, is_approved: true });
  if (error) throw error;
}

type Bounds = { north: number; south: number; east: number; west: number };

export async function getResourcesInBounds(milestone: string, b: Bounds) {
  const { data, error } = await allRows(() =>
    supabase
      .from("care_resources")
      .select(LIST_COLUMNS, { count: "exact" })
      .eq("milestone", milestone)
      .gte("lat", b.south)
      .lte("lat", b.north)
      .gte("lng", b.west)
      .lte("lng", b.east)
      .order("name")
      .order("id"),
  );
  if (error) {
    throw handleSupabaseError(error, {
      operation: "getResourcesInBounds",
      table: "care_resources",
    });
  }
  return (data ?? []).map((r) => ({
    ...r,
    coordinates: r.lat != null && r.lng != null ? { lat: r.lat, lng: r.lng } : null,
  }));
}

type AddressFields = {
  address: string;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  country: string;
};

export async function updateResourceAddress(resourceId: string, fields: AddressFields) {
  if (!resourceId) throw new Error("Resource ID is required");
  if (!fields.address) throw new Error("Address is required");
  if (!fields.country) throw new Error("Country code is required");

  const coords = await geocodeAddress({
    address: fields.address,
    city: fields.city || "",
    state: fields.state || "",
    zipCode: fields.zip_code || "",
    country: fields.country,
  });
  if (!coords) {
    throw new Error("Failed to geocode the new address. Please verify the address is correct.");
  }

  const { data, error } = await supabase
    .from("care_resources")
    .update({
      address: fields.address.trim(),
      city: fields.city?.trim() || null,
      state: fields.state?.trim() || null,
      zip_code: fields.zip_code?.trim() || null,
      country: fields.country.toUpperCase().trim(),
      coordinates: `POINT(${coords.lng} ${coords.lat})`,
      lat: coords.lat,
      lng: coords.lng,
      radius_m: null,
    })
    .eq("id", resourceId)
    .select()
    .single();
  if (error) {
    throw handleSupabaseError(error, {
      operation: "updateResourceAddress",
      table: "care_resources",
    });
  }
  return { ...data, coordinates: { lat: data.lat, lng: data.lng } };
}
