"use client";

import { AlertCircle, CheckCircle2 } from "@/lib/icons/lucide";
import { projectPublishAccuracyErrors } from "@/lib/project-listing-accuracy";
import { formatInr, type ProjectFormValues } from "../types";

type Props = {
  form: ProjectFormValues;
};

export function ReviewStep({ form }: Props) {
  const sizeLabel =
    form.sizeFrom != null || form.sizeTo != null
      ? `${form.sizeFrom ?? "—"} – ${form.sizeTo ?? "—"} sq.ft`
      : "—";
  const priceLabel =
    form.priceFrom != null || form.priceTo != null
      ? `${formatInr(form.priceFrom)} – ${formatInr(form.priceTo)}`
      : "—";
  const accuracyErrors = projectPublishAccuracyErrors(form);

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-lg font-serif font-black text-indigo">Review & Publish</h2>
        <p className="text-charcoal/50 text-[11px] font-semibold mt-1">
          Confirm every field required for an accurate public project listing.
        </p>
      </div>

      <div className="space-y-5 text-left">
        {accuracyErrors.length === 0 ? (
          <div className="flex gap-3 rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold leading-none text-emerald-950">Ready to submit</p>
              <p className="mt-1.5 text-emerald-800/80">
                Inventory, pricing, timeline, contact, and photos look complete for review.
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
          {(
            [
              ["Title", form.title],
              ["Role", form.ownershipRole],
              ["Stage", form.lifecycle],
              ["City", `${form.city}${form.state ? `, ${form.state}` : ""}`],
              ["Locality", form.locality],
              ["Inventory", form.propertyTypes.join(", ") || "—"],
              ["Configurations", form.configurations.join(", ") || "—"],
              ["Size", sizeLabel],
              ["Price", priceLabel],
              ["Launch", form.launchDate || "—"],
              ["Possession", form.possessionDate || "—"],
              ["Contact", `${form.contactName} · ${form.contactPhone}`],
              ["Amenities", `${form.amenities.length} selected`],
              ["Images", `${form.images.length} photos`],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-indigo/5 bg-sand/15 px-4 py-3">
              <p className="text-[9px] font-black uppercase tracking-widest text-charcoal/45">
                {label}
              </p>
              <p className="mt-1 line-clamp-2 text-xs font-bold text-charcoal">{value || "—"}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-3 rounded-3xl border border-amber-500/20 bg-amber-500/5 p-5 text-xs font-semibold leading-relaxed text-amber-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold leading-none text-amber-900">Verification pending</p>
            <p className="mt-1.5 text-amber-700/80">
              Submitting marks this project as &quot;Pending Review&quot;. An admin verifies
              details before it appears publicly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
