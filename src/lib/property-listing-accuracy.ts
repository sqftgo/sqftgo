import type { Property } from "@/types";
import { hasNearbyLandmarks, NEARBY_REQUIRED_MESSAGE } from "@/lib/user-listings";

/** Types that show BHK / baths on the public Property Profile quick facts. */
export const RESIDENTIAL_PROPERTY_TYPES = [
  "Home",
  "Villa",
  "Hotel",
  "Apartment",
] as const satisfies readonly Property["type"][];

export type ResidentialPropertyType = (typeof RESIDENTIAL_PROPERTY_TYPES)[number];

export function isResidentialPropertyType(
  type: string
): type is ResidentialPropertyType {
  return (RESIDENTIAL_PROPERTY_TYPES as readonly string[]).includes(type);
}

/**
 * Firecrawl Alexandria + public search treat sale inventory as `sell`.
 * Legacy `buy` values still display as For Sale on the profile — normalize on write.
 */
export function normalizeListingPurpose(
  purpose: Property["purpose"] | string
): Property["purpose"] {
  if (purpose === "buy") return "sell";
  if (purpose === "sell" || purpose === "rent" || purpose === "lease") {
    return purpose;
  }
  return "sell";
}

export function hasMapCoordinates(input: {
  latitude?: number | null;
  longitude?: number | null;
}): boolean {
  return (
    input.latitude != null &&
    Number.isFinite(input.latitude) &&
    input.longitude != null &&
    Number.isFinite(input.longitude)
  );
}

export function hasListingPhotos(images?: string[] | null): boolean {
  return Boolean(images?.some((url) => typeof url === "string" && url.trim().startsWith("http")));
}

export type ListingAccuracyInput = {
  title?: string | null;
  type?: string | null;
  purpose?: string | null;
  description?: string | null;
  city?: string | null;
  locality?: string | null;
  size?: number | null;
  price?: number | null;
  furnished?: string | null;
  bhk?: number | null;
  bathrooms?: number | null;
  images?: string[] | null;
  latitude?: number | null;
  longitude?: number | null;
  nearbyHospital?: string | null;
  nearbySchool?: string | null;
  nearbyTransportation?: string | null;
  reraId?: string | null;
  reraApproved?: boolean | null;
};

/**
 * Gaps that would make the public Property Profile / Firecrawl get_property
 * record incomplete or misleading. Used before publish (not drafts).
 */
export function listingPublishAccuracyErrors(
  input: ListingAccuracyInput
): string[] {
  const errors: string[] = [];

  if (!input.title?.trim() || input.title.trim().length < 3) {
    errors.push("Add a clear property title (shown as the profile headline).");
  }
  if (!input.type?.trim()) {
    errors.push("Select a property type that matches the listing.");
  }
  if (!input.description?.trim() || input.description.trim().length < 40) {
    errors.push(
      "Write a real description (at least 40 characters) for the About section."
    );
  }
  if (!input.city?.trim()) {
    errors.push("Choose a city from the live locations catalog.");
  }
  if (!input.locality?.trim()) {
    errors.push("Add the locality / area shown under the profile address.");
  }
  if (input.size == null || !Number.isFinite(input.size) || input.size <= 0) {
    errors.push("Enter area in sq.ft. (shown in profile quick facts).");
  }
  if (input.price == null || !Number.isFinite(input.price) || input.price <= 0) {
    errors.push("Enter a listed price greater than zero.");
  }
  if (!input.furnished?.trim()) {
    errors.push("Select furnishing status for the profile quick facts.");
  }
  if (!hasNearbyLandmarks(input)) {
    errors.push(NEARBY_REQUIRED_MESSAGE);
  }
  if (!hasMapCoordinates(input)) {
    errors.push(
      "Pin the exact location on the map so the Property Profile map matches the listing."
    );
  }
  if (!hasListingPhotos(input.images)) {
    errors.push(
      "Upload at least one real photo — placeholder images are not allowed on the Property Profile."
    );
  }

  if (input.type && isResidentialPropertyType(input.type)) {
    if (input.bhk == null || !Number.isFinite(input.bhk) || input.bhk < 1) {
      errors.push("Enter BHK for residential listings (shown on the Property Profile).");
    }
    if (
      input.bathrooms == null ||
      !Number.isFinite(input.bathrooms) ||
      input.bathrooms < 1
    ) {
      errors.push(
        "Enter bathroom count for residential listings (shown on the Property Profile)."
      );
    }
  }

  if (input.reraApproved && !input.reraId?.trim()) {
    errors.push("RERA approved requires a RERA ID so the profile badge stays accurate.");
  }

  return errors;
}
