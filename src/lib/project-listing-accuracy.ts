import type { Project } from "@/types";

export type ProjectAccuracyInput = {
  title?: string | null;
  description?: string | null;
  city?: string | null;
  locality?: string | null;
  ownershipRole?: string | null;
  lifecycle?: string | null;
  propertyTypes?: string[] | null;
  configurations?: string[] | null;
  priceFrom?: number | null;
  priceTo?: number | null;
  sizeFrom?: number | null;
  sizeTo?: number | null;
  images?: string[] | null;
  contactName?: string | null;
  contactPhone?: string | null;
  possessionDate?: string | null;
  launchDate?: string | null;
};

/**
 * Gaps that would make a public project profile incomplete or misleading.
 * Used before submit for review (not drafts).
 */
export function projectPublishAccuracyErrors(
  input: ProjectAccuracyInput
): string[] {
  const errors: string[] = [];

  if (!input.title?.trim() || input.title.trim().length < 3) {
    errors.push("Add a clear project title (public project profile headline).");
  }
  if (!input.description?.trim() || input.description.trim().length < 40) {
    errors.push(
      "Write a real project description (at least 40 characters) for the About section."
    );
  }
  if (!input.city?.trim()) {
    errors.push("Choose a city from the live locations catalog.");
  }
  if (!input.locality?.trim() || input.locality.trim().length < 2) {
    errors.push("Add the project locality / area.");
  }
  if (!input.ownershipRole?.trim()) {
    errors.push("Select your role (Owner, Builder, or Marketing Partner).");
  }
  if (!input.lifecycle?.trim()) {
    errors.push("Select project lifecycle (Upcoming, Under Construction, or Ready).");
  }
  if (!input.propertyTypes?.length) {
    errors.push("Select at least one inventory property type.");
  }
  if (!input.configurations?.length) {
    errors.push("Add at least one configuration buyers can choose (e.g. 2 BHK, Shop).");
  }
  if (
    (input.priceFrom == null || !Number.isFinite(input.priceFrom)) &&
    (input.priceTo == null || !Number.isFinite(input.priceTo))
  ) {
    errors.push("Enter a price from and/or price to so buyers see a real range.");
  }
  if (
    input.priceFrom != null &&
    input.priceTo != null &&
    input.priceFrom > input.priceTo
  ) {
    errors.push("Price “to” must be greater than or equal to price “from”.");
  }
  if (
    input.sizeFrom != null &&
    input.sizeTo != null &&
    input.sizeFrom > input.sizeTo
  ) {
    errors.push("Size “to” must be greater than or equal to size “from”.");
  }
  if (!input.images?.some((url) => typeof url === "string" && url.startsWith("http"))) {
    errors.push("Upload at least one real project photo before submitting.");
  }
  if (!input.contactName?.trim()) {
    errors.push("Contact name is required on the project profile.");
  }
  if (!input.contactPhone?.trim() || input.contactPhone.trim().length < 5) {
    errors.push("Contact phone is required so buyers can reach you.");
  }
  if (!input.possessionDate?.trim() && !input.launchDate?.trim()) {
    errors.push("Add a launch or possession date for the project timeline.");
  }

  return errors;
}

export function projectDraftAccuracyErrors(
  input: ProjectAccuracyInput
): string[] {
  const errors: string[] = [];
  if (!input.title?.trim() || input.title.trim().length < 3) {
    errors.push("Title must be at least 3 characters to save a draft.");
  }
  if (!input.city?.trim()) {
    errors.push("City is required even for drafts.");
  }
  return errors;
}

export type ProjectFormLike = Pick<
  Project,
  | "title"
  | "description"
  | "city"
  | "locality"
  | "ownershipRole"
  | "lifecycle"
  | "propertyTypes"
  | "configurations"
  | "priceFrom"
  | "priceTo"
  | "sizeFrom"
  | "sizeTo"
  | "images"
  | "contactName"
  | "contactPhone"
  | "possessionDate"
  | "launchDate"
>;
