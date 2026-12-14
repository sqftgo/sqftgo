/**
 * Google Maps env helpers.
 * Add keys in `.env.local` later — UI degrades gracefully when unset.
 */

export function getGoogleMapsApiKey(): string | null {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  return key || null;
}

/** Optional Map ID for cloud-styled / Advanced Marker maps. */
export function getGoogleMapsMapId(): string | null {
  const id = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID?.trim();
  return id || null;
}

export function isGoogleMapsConfigured(): boolean {
  return Boolean(getGoogleMapsApiKey());
}

/** Default map center — Udaipur (primary SqftGo market). */
export const DEFAULT_MAP_CENTER = { lat: 24.5854, lng: 73.7125 } as const;

export const DEFAULT_MAP_ZOOM = 12;
export const PROPERTY_PIN_ZOOM = 16;
