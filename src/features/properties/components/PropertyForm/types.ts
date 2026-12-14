import type { Property } from "@/types";
import { normalizeListingPurpose } from "@/lib/property-listing-accuracy";

export type PropertyFormSubmitData = {
  title: string;
  type: Property["type"];
  purpose: Property["purpose"];
  description: string;
  city: string;
  state: string;
  country: string;
  locality: string;
  formattedAddress?: string | null;
  placeId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  pinAdjusted?: boolean;
  nearbyHospital?: string;
  nearbySchool?: string;
  nearbyTransportation?: string;
  size: number;
  bhk?: number;
  bathrooms?: number;
  parking?: number;
  yearBuilt?: number;
  furnished: Property["furnished"];
  price: number;
  /** Optional charges shown on the public property profile when set. */
  priceBreakdown?: Property["priceBreakdown"];
  amenities: string[];
  images: string[];
  seoTitle?: string;
  seoDescription?: string;
  reraId?: string;
  reraApproved?: boolean;
  status: Property["status"];
};

export type FormState = {
  title: string;
  type: string;
  purpose: string;
  description: string;
  city: string;
  state: string;
  country: string;
  locality: string;
  formattedAddress: string;
  placeId: string;
  latitude: string;
  longitude: string;
  pinAdjusted: boolean;
  nearbyHospital: string;
  nearbySchool: string;
  nearbyTransportation: string;
  size: string;
  bhk: string;
  bathrooms: string;
  parking: string;
  yearBuilt: string;
  furnished: string;
  price: string;
  maintenance: string;
  securityDeposit: string;
  registrationFees: string;
  gst: string;
  amenities: string[];
  images: string[];
  seoTitle: string;
  seoDescription: string;
  reraId: string;
  status: Property["status"];
};

export type PropertyFormProps = {
  mode: "create" | "edit";
  initialProperty?: Property;
  onSubmit: (data: PropertyFormSubmitData) => void | Promise<void>;
  /** Where to go after saving; owners return to My Listings, dealers to their dashboard. */
  returnPath?: string;
};

export type SetFormField = (k: keyof FormState, v: FormState[keyof FormState]) => void;

export function propertyToForm(prop: Property): FormState {
  return {
    title: prop.title,
    type: prop.type,
    purpose: prop.purpose,
    description: prop.description,
    city: prop.city,
    state: prop.state || "Rajasthan",
    country: prop.country || "India",
    locality: prop.locality,
    formattedAddress: prop.formattedAddress || "",
    placeId: prop.placeId || "",
    latitude: prop.latitude != null ? String(prop.latitude) : "",
    longitude: prop.longitude != null ? String(prop.longitude) : "",
    pinAdjusted: Boolean(prop.pinAdjusted),
    nearbyHospital: prop.nearbyHospital || "",
    nearbySchool: prop.nearbySchool || "",
    nearbyTransportation: prop.nearbyTransportation || "",
    size: String(prop.size),
    bhk: String(prop.bhk || ""),
    bathrooms: String(prop.bathrooms || ""),
    parking: String(prop.parking || ""),
    yearBuilt: String(prop.yearBuilt || ""),
    furnished: prop.furnished,
    price: String(prop.price),
    maintenance: prop.priceBreakdown?.maintenance != null ? String(prop.priceBreakdown.maintenance) : "",
    securityDeposit:
      prop.priceBreakdown?.securityDeposit != null ? String(prop.priceBreakdown.securityDeposit) : "",
    registrationFees:
      prop.priceBreakdown?.registrationFees != null ? String(prop.priceBreakdown.registrationFees) : "",
    gst: prop.priceBreakdown?.gst != null ? String(prop.priceBreakdown.gst) : "",
    amenities: prop.amenities,
    images: prop.images?.length ? [...prop.images] : [],
    seoTitle: prop.seoTitle || "",
    seoDescription: prop.seoDescription || "",
    reraId: prop.reraId || "",
    status: prop.status,
  };
}

export function emptyForm(): FormState {
  return {
    title: "",
    type: "Villa",
    purpose: "sell",
    description: "",
    city: "Udaipur",
    state: "Rajasthan",
    country: "India",
    locality: "",
    formattedAddress: "",
    placeId: "",
    latitude: "",
    longitude: "",
    pinAdjusted: false,
    nearbyHospital: "",
    nearbySchool: "",
    nearbyTransportation: "",
    size: "",
    bhk: "",
    bathrooms: "",
    parking: "",
    yearBuilt: "",
    furnished: "Semi-Furnished",
    price: "",
    maintenance: "",
    securityDeposit: "",
    registrationFees: "",
    gst: "",
    amenities: [],
    images: [],
    seoTitle: "",
    seoDescription: "",
    reraId: "",
    status: "Pending Review",
  };
}

function optionalMoney(value: string): number | undefined {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 && value.trim() !== "" ? n : undefined;
}

/** Build priceBreakdown only when at least one charge field is managed. */
export function formPriceBreakdown(form: FormState): Property["priceBreakdown"] | undefined {
  const basePrice = parseInt(form.price, 10) || 0;
  const maintenance = optionalMoney(form.maintenance);
  const securityDeposit = optionalMoney(form.securityDeposit);
  const registrationFees = optionalMoney(form.registrationFees);
  const gst = optionalMoney(form.gst);
  if (
    maintenance === undefined &&
    securityDeposit === undefined &&
    registrationFees === undefined &&
    gst === undefined
  ) {
    return undefined;
  }
  return {
    basePrice,
    maintenance: maintenance ?? 0,
    securityDeposit,
    registrationFees,
    gst,
  };
}

export function toSubmitData(form: FormState, status: Property["status"]): PropertyFormSubmitData {
  const purpose = normalizeListingPurpose(form.purpose);
  const reraId = form.reraId.trim() || undefined;
  return {
    title: form.title.trim(),
    type: form.type as Property["type"],
    purpose,
    description: form.description.trim(),
    city: form.city,
    state: form.state,
    country: form.country,
    locality: form.locality.trim(),
    formattedAddress: form.formattedAddress.trim() || null,
    placeId: form.placeId.trim() || null,
    latitude: form.latitude !== "" ? Number(form.latitude) : null,
    longitude: form.longitude !== "" ? Number(form.longitude) : null,
    pinAdjusted: form.pinAdjusted,
    nearbyHospital: form.nearbyHospital.trim(),
    nearbySchool: form.nearbySchool.trim(),
    nearbyTransportation: form.nearbyTransportation.trim(),
    size: parseInt(form.size, 10) || 0,
    bhk: parseInt(form.bhk, 10) || undefined,
    bathrooms: parseInt(form.bathrooms, 10) || undefined,
    parking: parseInt(form.parking, 10) || undefined,
    yearBuilt: parseInt(form.yearBuilt, 10) || undefined,
    furnished: form.furnished as Property["furnished"],
    price: parseInt(form.price, 10) || 0,
    priceBreakdown: formPriceBreakdown(form),
    amenities: form.amenities,
    images: form.images.filter((url) => url.startsWith("http")),
    seoTitle: form.seoTitle.trim() || form.title.trim(),
    seoDescription: form.seoDescription.trim() || form.description.trim().slice(0, 160),
    reraId,
    reraApproved: Boolean(reraId),
    status,
  };
}
