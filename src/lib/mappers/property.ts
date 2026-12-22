import type { Property } from "@/types";
import type { PropertyInsert, PropertyRow, PropertyStatusDb, PropertyUpdate } from "@/types/database";

const UI_TO_DB_STATUS: Record<Property["status"], PropertyStatusDb> = {
  Draft: "draft",
  "Pending Review": "pending_review",
  Active: "active",
  Sold: "sold",
  Rented: "rented",
  Rejected: "rejected",
};

const DB_TO_UI_STATUS: Record<PropertyStatusDb, Property["status"]> = {
  draft: "Draft",
  pending_review: "Pending Review",
  active: "Active",
  sold: "Sold",
  rented: "Rented",
  rejected: "Rejected",
};

export function toDbStatus(status: Property["status"]): PropertyStatusDb {
  return UI_TO_DB_STATUS[status];
}

export function toUiStatus(status: PropertyStatusDb): Property["status"] {
  return DB_TO_UI_STATUS[status];
}

function num(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

export function mapPropertyRow(row: PropertyRow): Property {
  return {
    id: row.id,
    title: row.title,
    price: num(row.price),
    type: row.type,
    purpose: row.purpose,
    bhk: row.bhk ?? undefined,
    bathrooms: row.bathrooms ?? undefined,
    parking: row.parking ?? undefined,
    yearBuilt: row.year_built ?? undefined,
    city: row.city,
    state: row.state ?? undefined,
    country: row.country ?? undefined,
    locality: row.locality,
    formattedAddress: row.formatted_address ?? null,
    placeId: row.place_id ?? null,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    pinAdjusted: row.pin_adjusted ?? false,
    nearbyHospital: row.nearby_hospital ?? undefined,
    nearbySchool: row.nearby_school ?? undefined,
    nearbyTransportation: row.nearby_transportation ?? undefined,
    size: num(row.size),
    furnished: row.furnished,
    description: row.description,
    amenities: row.amenities ?? [],
    images: row.images ?? [],
    videoUrl: row.video_url ?? undefined,
    ownerName: row.owner_name,
    ownerPhone: row.owner_phone,
    ownerEmail: row.owner_email ?? undefined,
    ownerId: row.owner_id,
    inquiryCount: row.inquiry_count,
    status: toUiStatus(row.status),
    rejectionReason: row.rejection_reason ?? null,
    featured: row.featured,
    reraApproved: row.rera_approved,
    reraId: row.rera_id ?? undefined,
    verifiedDate: row.verified_date ?? undefined,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
    verificationChecks: (row.verification_checks as Property["verificationChecks"]) ?? undefined,
    priceBreakdown: (row.price_breakdown as Property["priceBreakdown"]) ?? undefined,
  };
}

export function mapCreateToInsert(input: {
  ownerId: string;
  title: string;
  price: number;
  type: Property["type"];
  purpose: Property["purpose"];
  bhk?: number;
  bathrooms?: number;
  parking?: number;
  yearBuilt?: number;
  city: string;
  state?: string;
  country?: string;
  locality: string;
  formattedAddress?: string | null;
  placeId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  pinAdjusted?: boolean;
  nearbyHospital?: string | null;
  nearbySchool?: string | null;
  nearbyTransportation?: string | null;
  size: number;
  furnished: Property["furnished"];
  description: string;
  amenities: string[];
  images: string[];
  videoUrl?: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
  status: Property["status"];
  featured: boolean;
  reraApproved?: boolean;
  reraId?: string;
  verifiedDate?: string;
  seoTitle?: string;
  seoDescription?: string;
  verificationChecks?: Partial<NonNullable<Property["verificationChecks"]>> | null;
  priceBreakdown?: Property["priceBreakdown"] | null;
}): PropertyInsert {
  return {
    owner_id: input.ownerId,
    title: input.title,
    price: input.price,
    type: input.type,
    purpose: input.purpose,
    bhk: input.bhk ?? null,
    bathrooms: input.bathrooms ?? null,
    parking: input.parking ?? null,
    year_built: input.yearBuilt ?? null,
    city: input.city,
    state: input.state ?? null,
    country: input.country ?? "India",
    locality: input.locality,
    formatted_address: input.formattedAddress?.trim() || null,
    place_id: input.placeId?.trim() || null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    pin_adjusted: input.pinAdjusted ?? false,
    nearby_hospital: input.nearbyHospital?.trim() || null,
    nearby_school: input.nearbySchool?.trim() || null,
    nearby_transportation: input.nearbyTransportation?.trim() || null,
    size: input.size,
    furnished: input.furnished,
    description: input.description,
    amenities: input.amenities,
    images: input.images,
    video_url: input.videoUrl ?? null,
    owner_name: input.ownerName,
    owner_phone: input.ownerPhone,
    owner_email: input.ownerEmail ?? null,
    status: toDbStatus(input.status),
    featured: input.featured,
    rera_approved: input.reraApproved ?? false,
    rera_id: input.reraId ?? null,
    verified_date: input.verifiedDate ?? null,
    seo_title: input.seoTitle ?? null,
    seo_description: input.seoDescription ?? null,
    verification_checks: (input.verificationChecks ?? null) as PropertyInsert["verification_checks"],
    price_breakdown: (input.priceBreakdown ?? null) as PropertyInsert["price_breakdown"],
  };
}

export function mapUpdateToPatch(updates: Partial<Property>): PropertyUpdate {
  const patch: PropertyUpdate = {};
  if (updates.title !== undefined) patch.title = updates.title;
  if (updates.price !== undefined) patch.price = updates.price;
  if (updates.type !== undefined) patch.type = updates.type;
  if (updates.purpose !== undefined) patch.purpose = updates.purpose;
  if (updates.bhk !== undefined) patch.bhk = updates.bhk;
  if (updates.bathrooms !== undefined) patch.bathrooms = updates.bathrooms;
  if (updates.parking !== undefined) patch.parking = updates.parking;
  if (updates.yearBuilt !== undefined) patch.year_built = updates.yearBuilt;
  if (updates.city !== undefined) patch.city = updates.city;
  if (updates.state !== undefined) patch.state = updates.state;
  if (updates.country !== undefined) patch.country = updates.country;
  if (updates.locality !== undefined) patch.locality = updates.locality;
  if (updates.formattedAddress !== undefined) {
    patch.formatted_address = updates.formattedAddress?.trim() || null;
  }
  if (updates.placeId !== undefined) {
    patch.place_id = updates.placeId?.trim() || null;
  }
  if (updates.latitude !== undefined) patch.latitude = updates.latitude;
  if (updates.longitude !== undefined) patch.longitude = updates.longitude;
  if (updates.pinAdjusted !== undefined) patch.pin_adjusted = updates.pinAdjusted;
  if (updates.nearbyHospital !== undefined) {
    patch.nearby_hospital = updates.nearbyHospital?.trim() || null;
  }
  if (updates.nearbySchool !== undefined) {
    patch.nearby_school = updates.nearbySchool?.trim() || null;
  }
  if (updates.nearbyTransportation !== undefined) {
    patch.nearby_transportation = updates.nearbyTransportation?.trim() || null;
  }
  if (updates.size !== undefined) patch.size = updates.size;
  if (updates.furnished !== undefined) patch.furnished = updates.furnished;
  if (updates.description !== undefined) patch.description = updates.description;
  if (updates.amenities !== undefined) patch.amenities = updates.amenities;
  if (updates.images !== undefined) patch.images = updates.images;
  if (updates.videoUrl !== undefined) patch.video_url = updates.videoUrl;
  if (updates.ownerName !== undefined) patch.owner_name = updates.ownerName;
  if (updates.ownerPhone !== undefined) patch.owner_phone = updates.ownerPhone;
  if (updates.ownerEmail !== undefined) patch.owner_email = updates.ownerEmail;
  if (updates.inquiryCount !== undefined) patch.inquiry_count = updates.inquiryCount;
  if (updates.status !== undefined) patch.status = toDbStatus(updates.status);
  if (updates.rejectionReason !== undefined) {
    patch.rejection_reason = updates.rejectionReason?.trim()
      ? updates.rejectionReason.trim()
      : null;
  }
  if (updates.featured !== undefined) patch.featured = updates.featured;
  if (updates.reraApproved !== undefined) patch.rera_approved = updates.reraApproved;
  if (updates.reraId !== undefined) patch.rera_id = updates.reraId;
  if (updates.verifiedDate !== undefined) patch.verified_date = updates.verifiedDate;
  if (updates.seoTitle !== undefined) patch.seo_title = updates.seoTitle;
  if (updates.seoDescription !== undefined) patch.seo_description = updates.seoDescription;
  if (updates.verificationChecks !== undefined) {
    patch.verification_checks = updates.verificationChecks as PropertyUpdate["verification_checks"];
  }
  if (updates.priceBreakdown !== undefined) {
    patch.price_breakdown = updates.priceBreakdown as PropertyUpdate["price_breakdown"];
  }
  return patch;
}
