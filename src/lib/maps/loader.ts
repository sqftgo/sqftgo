"use client";

import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { getGoogleMapsApiKey } from "./config";

let optionsApplied = false;
let mapsPromise: Promise<google.maps.MapsLibrary> | null = null;
let placesPromise: Promise<google.maps.PlacesLibrary> | null = null;
let geocodingPromise: Promise<google.maps.GeocodingLibrary> | null = null;
let markerPromise: Promise<google.maps.MarkerLibrary> | null = null;

function ensureOptions(): string {
  const key = getGoogleMapsApiKey();
  if (!key) {
    throw new Error(
      "Google Maps is not configured. Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env.local."
    );
  }
  if (!optionsApplied) {
    setOptions({
      key,
      v: "weekly",
      // Places (New) AutocompleteSuggestion + Maps + Geocoding + AdvancedMarker
      libraries: ["places", "marker", "geocoding"],
    });
    optionsApplied = true;
  }
  return key;
}

/** Load Maps JS once; reuse across autocomplete, pin picker, and public map. */
export function loadMapsLibrary(): Promise<google.maps.MapsLibrary> {
  ensureOptions();
  if (!mapsPromise) {
    mapsPromise = importLibrary("maps");
  }
  return mapsPromise;
}

export function loadPlacesLibrary(): Promise<google.maps.PlacesLibrary> {
  ensureOptions();
  if (!placesPromise) {
    placesPromise = importLibrary("places");
  }
  return placesPromise;
}

export function loadGeocodingLibrary(): Promise<google.maps.GeocodingLibrary> {
  ensureOptions();
  if (!geocodingPromise) {
    geocodingPromise = importLibrary("geocoding");
  }
  return geocodingPromise;
}

export function loadMarkerLibrary(): Promise<google.maps.MarkerLibrary> {
  ensureOptions();
  if (!markerPromise) {
    markerPromise = importLibrary("marker");
  }
  return markerPromise;
}

export async function preloadMapsStack(): Promise<void> {
  ensureOptions();
  await Promise.all([
    loadMapsLibrary(),
    loadPlacesLibrary(),
    loadGeocodingLibrary(),
    loadMarkerLibrary(),
  ]);
}
