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

type ResourceQuery = {
  milestone: string;
  latitude?: number;
  longitude?: number;
  radiusMiles?: number;
  tags?: string[];
  verifiedOnly?: boolean;
  limit?: number;
  offset?: number;
};

// filtering by distance happens client side, the rpc had type matching issues
export async function getResourcesByMilestoneAndLocation({
  milestone,
  latitude,
  longitude,
  radiusMiles = 50,
  tags = [],
  verifiedOnly = false,
  limit = 50,
  offset = 0,
}: ResourceQuery) {
  if (!milestone) throw new Error("Milestone is required");

  let query = supabase.from("care_resources").select("*").eq("milestone", milestone);
  if (tags.length) query = query.contains("tags", tags);
  if (verifiedOnly) query = query.eq("verified", true);

  const { data, error } = await query
    .range(offset, offset + limit - 1)
    .order("name", { ascending: true });
  if (error) {
    throw handleSupabaseError(error, {
      operation: "getResourcesByMilestoneAndLocation",
      table: "care_resources",
    });
  }

  let resources = (data || []).map((r) => ({
    ...r,
    coordinates: r.lat && r.lng ? { lat: r.lat, lng: r.lng } : null,
    distance: undefined as number | undefined,
  }));

  if (latitude && longitude) {
    resources = resources.filter((r) => {
      if (!r.coordinates) return false;
      r.distance = distanceMiles(latitude, longitude, r.coordinates.lat, r.coordinates.lng);
      return r.distance <= radiusMiles;
    });
    resources.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }
  return resources;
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
