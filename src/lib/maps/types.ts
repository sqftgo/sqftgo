export type LatLngLiteral = {
  lat: number;
  lng: number;
};

/** Result of Places Autocomplete selection (or reverse-geocode after pin drag). */
export type AddressSelection = {
  formattedAddress: string;
  locality?: string;
  city?: string;
  state?: string;
  country?: string;
  placeId?: string | null;
  location: LatLngLiteral;
  /** True when the user dragged the pin after Places default. */
  pinAdjusted: boolean;
};
