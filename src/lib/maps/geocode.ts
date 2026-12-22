"use client";

import { loadGeocodingLibrary, loadPlacesLibrary } from "./loader";
import type { AddressSelection, LatLngLiteral } from "./types";

type AddressComponentLike = {
  longText?: string | null;
  shortText?: string | null;
  types?: string[];
};

function pickComponent(
  components: AddressComponentLike[] | undefined,
  type: string
): string | undefined {
  const hit = components?.find((c) => c.types?.includes(type));
  return hit?.longText?.trim() || hit?.shortText?.trim() || undefined;
}

function fromAddressComponents(
  components: AddressComponentLike[] | undefined
): Pick<AddressSelection, "locality" | "city" | "state" | "country"> {
  const neighborhood =
    pickComponent(components, "neighborhood") ||
    pickComponent(components, "sublocality") ||
    pickComponent(components, "sublocality_level_1");
  const city =
    pickComponent(components, "locality") ||
    pickComponent(components, "administrative_area_level_2");
  const state = pickComponent(components, "administrative_area_level_1");
  const country = pickComponent(components, "country");
  return {
    locality: neighborhood || city,
    city,
    state,
    country,
  };
}

/**
 * Resolve Place details → coords. Prefer this over Geocoding when the user
 * picked a Places suggestion (avoids a second billed call).
 */
export async function resolvePlaceSelection(
  placeId: string
): Promise<AddressSelection> {
  const places = await loadPlacesLibrary();
  const place = new places.Place({ id: placeId });
  await place.fetchFields({
    fields: ["id", "location", "formattedAddress", "addressComponents", "displayName"],
  });

  const location = place.location;
  if (!location) {
    throw new Error("Selected place has no coordinates");
  }

  const parts = fromAddressComponents(
    place.addressComponents as AddressComponentLike[] | undefined
  );

  return {
    formattedAddress:
      place.formattedAddress?.trim() ||
      place.displayName?.trim() ||
      "Selected location",
    locality: parts.locality,
    city: parts.city,
    state: parts.state,
    country: parts.country || "India",
    placeId: place.id ?? placeId,
    location: { lat: location.lat(), lng: location.lng() },
    pinAdjusted: false,
  };
}

/** Reverse-geocode after pin drag. Call once on drag-end, not during drag. */
export async function reverseGeocode(
  location: LatLngLiteral
): Promise<Pick<AddressSelection, "formattedAddress" | "locality" | "city" | "state" | "country">> {
  const { Geocoder } = await loadGeocodingLibrary();
  const geocoder = new Geocoder();
  const response = await geocoder.geocode({ location });
  const result = response.results[0];
  if (!result) {
    return { formattedAddress: `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}` };
  }

  const classicComponents = result.address_components?.map((c) => ({
    longText: c.long_name,
    shortText: c.short_name,
    types: c.types,
  }));
  const parts = fromAddressComponents(classicComponents);

  return {
    formattedAddress: result.formatted_address,
    locality: parts.locality,
    city: parts.city,
    state: parts.state,
    country: parts.country || "India",
  };
}

/** Forward geocode free-text only when user did not pick a Places suggestion. */
export async function forwardGeocode(address: string): Promise<AddressSelection> {
  const trimmed = address.trim();
  if (!trimmed) throw new Error("Address is required");

  const { Geocoder } = await loadGeocodingLibrary();
  const geocoder = new Geocoder();
  const response = await geocoder.geocode({
    address: trimmed,
    componentRestrictions: { country: "IN" },
  });
  const result = response.results[0];
  if (!result?.geometry?.location) {
    throw new Error("Could not locate that address");
  }

  const classicComponents = result.address_components?.map((c) => ({
    longText: c.long_name,
    shortText: c.short_name,
    types: c.types,
  }));
  const parts = fromAddressComponents(classicComponents);
  const loc = result.geometry.location;

  return {
    formattedAddress: result.formatted_address,
    locality: parts.locality,
    city: parts.city,
    state: parts.state,
    country: parts.country || "India",
    placeId: result.place_id ?? null,
    location: { lat: loc.lat(), lng: loc.lng() },
    pinAdjusted: false,
  };
}
