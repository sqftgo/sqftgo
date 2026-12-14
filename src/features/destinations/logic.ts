import type { Property } from "@/types";
import { CITIES_WITHOUT_ALL, isAllBharatCity } from "@/constants/cities";
import { DESTINATIONS, TAGS, type Destination } from "./data/destinations";

export { DESTINATIONS, TAGS };

export type ProvidedLocation = {
  city: string;
  state?: string;
  active?: boolean;
  coverImageUrl?: string | null;
};

function resolveDestinationImage(loc: ProvidedLocation, destImage?: string): string {
  const cover = loc.coverImageUrl?.trim();
  if (cover) return cover;
  return destImage || "/DestinationHero.png";
}

function stubDestination(loc: ProvidedLocation): Destination {
  const city = loc.city.trim();
  return {
    name: city,
    title: city,
    desc: `Explore properties and local lifestyle in ${city}.`,
    image: resolveDestinationImage(loc),
    tag: loc.state?.trim() || "Bharat",
    vibe: "Marketplace city",
    investmentIndex: "—",
    topLocalities: [],
    averagePrice: "On request",
    agentName: "SqftGo Concierge",
    agentPhone: "",
    history: "",
    weddingVenues: [],
    uniqueWeddingProperties: [],
  };
}

/**
 * Destinations whose city exists in the admin locations catalog.
 * `name` / `tag` / `image` follow catalog spelling and admin cover URLs.
 * Cities not in the static DESTINATIONS pack still appear as lightweight stubs.
 */
export function destinationsForProvidedCities(
  locations: ProvidedLocation[],
  destinations: Destination[] = DESTINATIONS
): Destination[] {
  const provided = locations.filter((l) => l.active !== false && l.city.trim());
  const catalog: ProvidedLocation[] =
    provided.length > 0
      ? provided
      : CITIES_WITHOUT_ALL.map((city) => ({ city, active: true }));

  const byKey = new Map(catalog.map((l) => [l.city.trim().toLowerCase(), l] as const));
  const used = new Set<string>();

  const out: Destination[] = [];
  for (const dest of destinations) {
    const loc = byKey.get(dest.name.trim().toLowerCase());
    if (!loc) continue;
    used.add(loc.city.trim().toLowerCase());
    out.push({
      ...dest,
      name: loc.city,
      tag: loc.state?.trim() || dest.tag,
      image: resolveDestinationImage(loc, dest.image),
    });
  }

  for (const loc of catalog) {
    const key = loc.city.trim().toLowerCase();
    if (used.has(key)) continue;
    out.push(stubDestination(loc));
  }

  return out;
}

export function tagsForDestinations(destinations: Destination[]): string[] {
  const tags = [...new Set(destinations.map((d) => d.tag).filter(Boolean))];
  tags.sort((a, b) => a.localeCompare(b));
  return ["All", ...tags];
}

export type DestinationSortBy =
  | "recommended"
  | "properties"
  | "score"
  | "name"
  | "wedding";

export type CityCountMap = Record<string, number>;

export function destinationSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

export function normalizeDestinationSlug(slug: string): string {
  return decodeURIComponent(slug).trim().toLowerCase().replace(/\s+/g, "-");
}

/** Resolve a destination by URL slug from a provided catalog (admin locations + editorial pack). */
export function findDestinationBySlug(
  slug: string,
  destinations: Destination[] = DESTINATIONS
): Destination | undefined {
  const normalized = normalizeDestinationSlug(slug);
  return destinations.find((d) => destinationSlug(d.name) === normalized);
}

export function destinationListingsHref(name: string): string {
  return `/listings?city=${encodeURIComponent(name)}`;
}

export function weddingInventoryCount(dest: Destination): number {
  return (dest.weddingVenues?.length || 0) + (dest.uniqueWeddingProperties?.length || 0);
}

export function parseGrowthScore(investmentIndex: string | undefined): number {
  if (!investmentIndex) return 0;
  const n = parseFloat(investmentIndex.split("/")[0] || "0");
  return Number.isFinite(n) ? n : 0;
}

export function countActiveListingsByCity(properties: Property[]): CityCountMap {
  const counts: CityCountMap = {};
  for (const p of properties) {
    if (p.status !== "Active") continue;
    const city = p.city.trim().toLowerCase();
    if (!city) continue;
    counts[city] = (counts[city] || 0) + 1;
  }
  return counts;
}

export function listingsInDestination(
  properties: Property[],
  cityName: string,
  limit?: number
): Property[] {
  const city = cityName.trim().toLowerCase();
  const matches = properties.filter(
    (p) => p.status === "Active" && p.city.trim().toLowerCase() === city
  );
  return typeof limit === "number" ? matches.slice(0, limit) : matches;
}

export function averageGrowthScore(destinations: Destination[] = DESTINATIONS): string {
  const scores = destinations.map((d) => parseGrowthScore(d.investmentIndex)).filter((s) => s > 0);
  if (scores.length === 0) return "N/A";
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return `${avg.toFixed(1)}/10`;
}

/** Curated wedding venues + estate typologies across destinations (index/hero metric). */
export function totalWeddingHotspots(destinations: Destination[] = DESTINATIONS): number {
  return destinations.reduce((acc, d) => acc + weddingInventoryCount(d), 0);
}

/** Destinations that have any curated wedding inventory (filter chip semantics). */
export function countWeddingHotspotDestinations(
  destinations: Destination[] = DESTINATIONS
): number {
  return destinations.filter((d) => weddingInventoryCount(d) > 0).length;
}

export function growthScoreLabel(investmentIndex: string | undefined): string {
  const score = parseGrowthScore(investmentIndex);
  if (score <= 0) return "—";
  return `${score.toFixed(1)}/10`;
}

export function growthScoreBand(investmentIndex: string | undefined): string {
  const score = parseGrowthScore(investmentIndex);
  if (score <= 0) return "Unrated";
  if (score >= 8.5) return "Established";
  if (score >= 7) return "Growing";
  return "Emerging";
}

export function destinationServiceHref(args: {
  category: string;
  city?: string;
  fromPath?: string;
}): string {
  const params = new URLSearchParams();
  params.set("category", args.category);
  const city = args.city?.trim();
  if (city && !isAllBharatCity(city)) params.set("city", city);
  if (args.fromPath) params.set("from", args.fromPath);
  return `/services?${params.toString()}`;
}

export function countListingsInDestinations(
  properties: Property[],
  destinations: Destination[] = DESTINATIONS
): number {
  const cities = new Set(destinations.map((d) => d.name.trim().toLowerCase()));
  return properties.filter(
    (p) => p.status === "Active" && cities.has(p.city.trim().toLowerCase())
  ).length;
}

/**
 * Navbar city → destination region tag.
 * Prefer the static destination catalog, then admin locations.state when it matches a tag.
 */
export function regionForSelectedCity(
  selectedCity: string,
  locations: { city: string; state: string }[] = []
): string {
  const city = selectedCity.trim();
  if (!city || isAllBharatCity(city)) return "All";

  const dest = DESTINATIONS.find((d) => d.name.toLowerCase() === city.toLowerCase());
  if (dest) return dest.tag;

  const loc = locations.find((l) => l.city.toLowerCase() === city.toLowerCase());
  if (loc?.state) {
    const tag = TAGS.find(
      (t) => t !== "All" && t.toLowerCase() === loc.state.trim().toLowerCase()
    );
    if (tag) return tag;
  }

  return "All";
}

export function tagStatsForDestinations(
  cityPropertiesMap: CityCountMap,
  destinations: Destination[] = DESTINATIONS
): Record<string, { cities: number; listings: number }> {
  const tags = tagsForDestinations(destinations);
  const stats: Record<string, { cities: number; listings: number }> = {};
  for (const tag of tags) {
    const cities = tag === "All" ? destinations : destinations.filter((d) => d.tag === tag);
    const listings = cities.reduce(
      (acc, c) => acc + (cityPropertiesMap[c.name.toLowerCase()] || 0),
      0
    );
    stats[tag] = { cities: cities.length, listings };
  }
  return stats;
}

export function filterDestinations(args: {
  destinations?: Destination[];
  activeFilter: string;
  selectedCityRegion: string;
  limitToSelectedCityRegion: boolean;
  onlyWeddingDestinations: boolean;
}): Destination[] {
  const destinations = args.destinations ?? DESTINATIONS;
  return destinations.filter((d) => {
    const matchesRegion =
      !args.limitToSelectedCityRegion ||
      args.selectedCityRegion === "All" ||
      d.tag === args.selectedCityRegion;
    const matchesTag = args.activeFilter === "All" || d.tag === args.activeFilter;
    const matchesWedding =
      !args.onlyWeddingDestinations || weddingInventoryCount(d) > 0;
    return matchesRegion && matchesTag && matchesWedding;
  });
}

export function sortDestinations(
  list: Destination[],
  sortBy: DestinationSortBy,
  cityPropertiesMap: CityCountMap
): Destination[] {
  const sorted = [...list];
  if (sortBy === "properties") {
    sorted.sort(
      (a, b) =>
        (cityPropertiesMap[b.name.toLowerCase()] || 0) -
        (cityPropertiesMap[a.name.toLowerCase()] || 0)
    );
  } else if (sortBy === "score") {
    sorted.sort((a, b) => parseGrowthScore(b.investmentIndex) - parseGrowthScore(a.investmentIndex));
  } else if (sortBy === "name") {
    sorted.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortBy === "wedding") {
    sorted.sort((a, b) => weddingInventoryCount(b) - weddingInventoryCount(a));
  } else {
    sorted.sort((a, b) => recommendedScore(b, cityPropertiesMap) - recommendedScore(a, cityPropertiesMap));
  }
  return sorted;
}

function recommendedScore(dest: Destination, cityPropertiesMap: CityCountMap): number {
  const listings = cityPropertiesMap[dest.name.toLowerCase()] || 0;
  return listings * 2 + weddingInventoryCount(dest) * 3 + parseGrowthScore(dest.investmentIndex);
}
