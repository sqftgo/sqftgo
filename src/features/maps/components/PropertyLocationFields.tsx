"use client";

import React, { useCallback } from "react";
import { FormField } from "@/components/ui/FormField";
import type { AddressSelection, LatLngLiteral } from "@/lib/maps/types";
import { AddressAutocomplete } from "./AddressAutocomplete";
import { MapPinPicker } from "./MapPinPicker";

export type PropertyGeoState = {
  formattedAddress: string;
  latitude: number | null;
  longitude: number | null;
  placeId: string | null;
  pinAdjusted: boolean;
};

type PropertyLocationFieldsProps = {
  address: string;
  cityBias?: string;
  latitude: number | null;
  longitude: number | null;
  onAddressChange: (address: string) => void;
  onGeoChange: (geo: PropertyGeoState & { locality?: string; city?: string; state?: string; country?: string }) => void;
};

export function PropertyLocationFields({
  address,
  cityBias,
  latitude,
  longitude,
  onAddressChange,
  onGeoChange,
}: PropertyLocationFieldsProps) {
  const location: LatLngLiteral | null =
    latitude != null && longitude != null ? { lat: latitude, lng: longitude } : null;

  const applySelection = useCallback(
    (selection: AddressSelection) => {
      onGeoChange({
        formattedAddress: selection.formattedAddress,
        latitude: selection.location.lat,
        longitude: selection.location.lng,
        placeId: selection.placeId ?? null,
        pinAdjusted: selection.pinAdjusted,
        locality: selection.locality,
        city: selection.city,
        state: selection.state,
        country: selection.country,
      });
      onAddressChange(selection.formattedAddress);
    },
    [onAddressChange, onGeoChange]
  );

  return (
    <div className="space-y-4">
      <FormField
        label="Property address"
        required
        hint="Search with Google Places, then drag the pin to the exact spot."
      >
        <AddressAutocomplete
          value={address}
          cityBias={cityBias}
          onChange={onAddressChange}
          onSelect={applySelection}
        />
      </FormField>

      <MapPinPicker location={location} onLocationChange={applySelection} />
    </div>
  );
}
