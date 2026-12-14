"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  getGoogleMapsMapId,
  isGoogleMapsConfigured,
  PROPERTY_PIN_ZOOM,
} from "@/lib/maps/config";
import { reverseGeocode } from "@/lib/maps/geocode";
import { loadMapsLibrary, loadMarkerLibrary } from "@/lib/maps/loader";
import type { AddressSelection, LatLngLiteral } from "@/lib/maps/types";

type MapPinPickerProps = {
  location: LatLngLiteral | null;
  onLocationChange: (next: AddressSelection) => void;
  className?: string;
  heightClassName?: string;
};

function positionsEqual(a: LatLngLiteral | null, b: LatLngLiteral | null): boolean {
  if (!a || !b) return a === b;
  return Math.abs(a.lat - b.lat) < 1e-7 && Math.abs(a.lng - b.lng) < 1e-7;
}

function readLatLng(
  pos: google.maps.LatLng | google.maps.LatLngLiteral | google.maps.LatLngAltitude | null | undefined
): LatLngLiteral | null {
  if (!pos) return null;
  const latVal = (pos as { lat: number | (() => number) }).lat;
  const lngVal = (pos as { lng: number | (() => number) }).lng;
  const lat = typeof latVal === "function" ? latVal.call(pos) : Number(latVal);
  const lng = typeof lngVal === "function" ? lngVal.call(pos) : Number(lngVal);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function MapPinPicker({
  location,
  onLocationChange,
  className = "",
  heightClassName = "h-64 md:h-72",
}: MapPinPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | google.maps.Marker | null>(
    null
  );
  const onChangeRef = useRef(onLocationChange);
  const lastAppliedRef = useRef<LatLngLiteral | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draggingHint, setDraggingHint] = useState(false);
  const configured = isGoogleMapsConfigured();

  useEffect(() => {
    onChangeRef.current = onLocationChange;
  }, [onLocationChange]);

  useEffect(() => {
    if (!configured || !containerRef.current || !location) return;
    let cancelled = false;

    (async () => {
      try {
        const [{ Map }, markerLib] = await Promise.all([
          loadMapsLibrary(),
          loadMarkerLibrary(),
        ]);
        if (cancelled || !containerRef.current) return;

        const mapId = getGoogleMapsMapId();

        if (!mapRef.current) {
          mapRef.current = new Map(containerRef.current, {
            center: location,
            zoom: PROPERTY_PIN_ZOOM,
            mapId: mapId || undefined,
            disableDefaultUI: true,
            zoomControl: true,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            gestureHandling: "greedy",
          });
        }

        const map = mapRef.current;

        const emitDragEnd = async (latLng: LatLngLiteral) => {
          setDraggingHint(false);
          lastAppliedRef.current = latLng;
          try {
            const reverse = await reverseGeocode(latLng);
            onChangeRef.current({
              formattedAddress: reverse.formattedAddress,
              locality: reverse.locality,
              city: reverse.city,
              state: reverse.state,
              country: reverse.country,
              placeId: null,
              location: latLng,
              pinAdjusted: true,
            });
          } catch {
            onChangeRef.current({
              formattedAddress: `${latLng.lat.toFixed(5)}, ${latLng.lng.toFixed(5)}`,
              location: latLng,
              pinAdjusted: true,
              placeId: null,
            });
          }
        };

        if (!markerRef.current) {
          if (mapId && markerLib.AdvancedMarkerElement) {
            const advanced = new markerLib.AdvancedMarkerElement({
              map,
              position: location,
              gmpDraggable: true,
              title: "Drag to exact property location",
            });
            advanced.addListener("dragstart", () => setDraggingHint(true));
            advanced.addListener("dragend", () => {
              const next = readLatLng(advanced.position);
              if (next) void emitDragEnd(next);
            });
            markerRef.current = advanced;
          } else {
            const classic = new google.maps.Marker({
              map,
              position: location,
              draggable: true,
              title: "Drag to exact property location",
            });
            classic.addListener("dragstart", () => setDraggingHint(true));
            classic.addListener("dragend", () => {
              const pos = classic.getPosition();
              if (!pos) return;
              void emitDragEnd({ lat: pos.lat(), lng: pos.lng() });
            });
            markerRef.current = classic;
          }
          lastAppliedRef.current = location;
        } else if (!positionsEqual(lastAppliedRef.current, location)) {
          // External update (Places selection) — move pin without recreating.
          map.panTo(location);
          map.setZoom(PROPERTY_PIN_ZOOM);
          const marker = markerRef.current;
          if ("position" in marker && !(marker instanceof google.maps.Marker)) {
            (marker as google.maps.marker.AdvancedMarkerElement).position = location;
          } else {
            (marker as google.maps.Marker).setPosition(location);
          }
          lastAppliedRef.current = location;
        }

        setReady(true);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Map failed to load");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [configured, location]);

  if (!configured) {
    return (
      <div
        className={`rounded-2xl border border-dashed border-indigo/15 bg-sand/20 flex items-center justify-center ${heightClassName} ${className}`}
      >
        <p className="text-xs font-semibold text-charcoal/45 px-6 text-center">
          Interactive map appears after you set{" "}
          <code className="font-mono text-[10px]">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code>.
        </p>
      </div>
    );
  }

  if (!location) {
    return (
      <div
        className={`rounded-2xl border border-dashed border-indigo/15 bg-sand/20 flex items-center justify-center ${heightClassName} ${className}`}
      >
        <p className="text-xs font-semibold text-charcoal/45 px-6 text-center">
          Select an address above to place the pin. You can drag it afterward.
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        ref={containerRef}
        className={`w-full overflow-hidden rounded-2xl border border-indigo/10 bg-sand/30 ${heightClassName}`}
        aria-label="Property location map"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-semibold text-charcoal/50">
          {draggingHint
            ? "Release to set the exact pin…"
            : ready
              ? "Drag the pin to fine-tune the exact property location."
              : "Loading map…"}
        </p>
        <p className="text-[10px] font-mono font-semibold text-charcoal/40">
          {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
        </p>
      </div>
      {error ? <p className="text-[10px] font-semibold text-rose-600">{error}</p> : null}
    </div>
  );
}
