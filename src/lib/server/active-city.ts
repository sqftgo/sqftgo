import type { SupabaseClient } from "@supabase/supabase-js";
import { isAllBharatCity } from "@/constants/cities";

export type ResolvedActiveCity = {
  city: string;
  state: string;
  country: string;
};

/**
 * Resolve a city string to the canonical active admin location.
 * Uses the partial index on lower(city) WHERE active for cheap lookups under traffic.
 */
export async function resolveActiveCity(
  supabase: SupabaseClient,
  rawCity: string
): Promise<ResolvedActiveCity | null> {
  const city = rawCity.trim();
  if (city.length < 2 || isAllBharatCity(city)) return null;

  const { data, error } = await supabase
    .from("locations")
    .select("city, state, country")
    .eq("active", true)
    .ilike("city", city)
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  // ilike can over-match; require exact case-insensitive equality.
  if (data.city.toLowerCase() !== city.toLowerCase()) return null;

  return {
    city: data.city,
    state: data.state,
    country: data.country,
  };
}

export async function listActiveLocations(
  supabase: SupabaseClient
): Promise<{
  city: string;
  state: string;
  country: string;
  coverImageUrl?: string | null;
  active?: boolean;
}[]> {
  const { data, error } = await supabase
    .from("locations")
    .select("city, state, country, cover_image_url, active")
    .eq("active", true)
    .order("sort_order", { ascending: true })
    .order("city", { ascending: true });

  if (error || !data) return [];
  return data.map((row) => ({
    city: row.city,
    state: row.state,
    country: row.country,
    coverImageUrl: row.cover_image_url ?? null,
    active: row.active !== false,
  }));
}

export async function requireActiveCity(
  supabase: SupabaseClient,
  rawCity: string
): Promise<{ ok: true; location: ResolvedActiveCity } | { ok: false; error: string }> {
  const location = await resolveActiveCity(supabase, rawCity);
  if (!location) {
    return {
      ok: false,
      error:
        "City must be an active platform location. Ask an admin to add it in Locations first.",
    };
  }
  return { ok: true, location };
}
