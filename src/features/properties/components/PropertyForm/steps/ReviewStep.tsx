"use client";

import { AlertCircle, CheckCircle2, MapPin } from "@/lib/icons/lucide";
import {
  hasMapCoordinates,
  isResidentialPropertyType,
  listingPublishAccuracyErrors,
} from "@/lib/property-listing-accuracy";
import type { FormState } from "../types";
import { formPriceBreakdown, toSubmitData } from "../types";

type ReviewStepProps = {
  form: FormState;
};

export function ReviewStep({ form }: ReviewStepProps) {
  const draft = toSubmitData(form, "Pending Review");
  const accuracyErrors = listingPublishAccuracyErrors(draft);
  const pinOk = hasMapCoordinates({
    latitude: draft.latitude,
    longitude: draft.longitude,
  });
  const breakdown = formPriceBreakdown(form);
  const isRent = form.purpose === "rent" || form.purpose === "lease";
  const residential = isResidentialPropertyType(form.type);

  const rows: Array<[string, string]> = [
    ["Title", form.title],
    ["Type", form.type],
    [
      "Purpose",
      form.purpose === "rent"
        ? "For Rent"
        : form.purpose === "lease"
          ? "For Lease"
          : "For Sale",
    ],
    ["City", `${form.city}, ${form.state}`],
    ["Locality", form.locality],
    [
      "Map pin",
      pinOk
        ? form.pinAdjusted
          ? "Pinned (dealer-adjusted)"
          : "Pinned from address"
        : "Missing — required for Property Profile map",
    ],
    ["Address", form.formattedAddress || "—"],
    ["Hospital", form.nearbyHospital],
    ["School", form.nearbySchool],
    ["Transportation", form.nearbyTransportation],
    ["Size", form.size ? `${form.size} sq.ft.` : "—"],
    ["Furnishing", form.furnished],
    ["BHK", form.bhk ? `${form.bhk} BHK` : residential ? "Required" : "—"],
    ["Bathrooms", form.bathrooms || (residential ? "Required" : "—")],
    ["Parking", form.parking || "—"],
    ["Year built", form.yearBuilt || "—"],
    [
      "Price",
      form.price ? `₹${parseInt(form.price, 10).toLocaleString("en-IN")}` : "—",
    ],
    [
      "Maintenance",
      form.maintenance
        ? `₹${parseInt(form.maintenance, 10).toLocaleString("en-IN")} / mo`
        : "—",
    ],
    [
      isRent ? "Security deposit" : "Registration",
      isRent
        ? form.securityDeposit
          ? `₹${parseInt(form.securityDeposit, 10).toLocaleString("en-IN")}`
          : "—"
        : form.registrationFees
          ? `₹${parseInt(form.registrationFees, 10).toLocaleString("en-IN")}`
          : "—",
    ],
    ...(isRent
      ? []
      : ([
          [
            "GST / taxes",
            form.gst ? `₹${parseInt(form.gst, 10).toLocaleString("en-IN")}` : "—",
          ],
        ] as Array<[string, string]>)),
    ["RERA ID", form.reraId || "—"],
    ["Amenities", `${form.amenities.length} selected`],
    ["Images", `${form.images.length} photos`],
    [
      "Pricing breakdown",
      breakdown ? "Will show on Property Profile" : "Not set (optional)",
    ],
  ];

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-lg font-serif font-black text-indigo">Review & Publish</h2>
        <p className="text-charcoal/50 text-[11px] font-semibold mt-1">
          Confirm every field that appears on the public Property Profile before submitting.
        </p>
      </div>

      <div className="space-y-5 text-left">
        {accuracyErrors.length === 0 ? (
          <div className="flex gap-3 rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold leading-none text-emerald-950">Profile-ready listing</p>
              <p className="mt-1.5 text-emerald-800/80">
                Required Property Profile fields match Firecrawl / public API expectations
                (type, purpose, location pin, nearby landmarks, photos, and residential specs).
              </p>
            </div>
          </div>
        ) : (
          <div className="flex gap-3 rounded-3xl border border-rose-200 bg-rose-50/70 p-4 text-xs font-semibold text-rose-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold leading-none text-rose-950">Fix before publish</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-rose-800/90">
                {accuracyErrors.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-indigo/5 bg-sand/15 px-4 py-3">
              <p className="text-[9px] font-black uppercase tracking-widest text-charcoal/45">
                {label}
              </p>
              <p className="mt-1 line-clamp-2 text-xs font-bold text-charcoal">{value || "—"}</p>
            </div>
          ))}
        </div>

        {!pinOk ? (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-[11px] font-semibold text-amber-900">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Without a map pin, the Property Profile falls back to a text search and Firecrawl
              consumers cannot rely on exact coordinates.
            </span>
          </div>
        ) : null}

        <div className="flex gap-3 rounded-3xl border border-amber-500/20 bg-amber-500/5 p-5 text-xs font-semibold leading-relaxed text-amber-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold leading-none text-amber-900">Verification pending</p>
            <p className="mt-1.5 text-amber-700/80">
              Submitting marks the listing &quot;Pending Review&quot;. Admin checks RERA and owner
              details before it goes live on the public Property Profile and API.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
