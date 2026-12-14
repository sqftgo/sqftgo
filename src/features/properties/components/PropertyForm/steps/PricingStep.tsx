"use client";

import { FormField, TextInput } from "@/components/ui/FormField";
import type { FormState, SetFormField } from "../types";

type PricingStepProps = {
  form: FormState;
  set: SetFormField;
};

function formatInr(value: string) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || value.trim() === "") return null;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function PricingStep({ form, set }: PricingStepProps) {
  const isRent = form.purpose === "rent" || form.purpose === "lease";
  const listedFmt = formatInr(form.price);

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-lg font-serif font-black text-indigo">Pricing & Charges</h2>
        <p className="text-charcoal/50 text-[11px] font-semibold mt-1">
          Listed price is required. Optional charges appear on the public property profile only when you fill them in.
        </p>
      </div>

      <div className="space-y-5 text-left">
        <div className="max-w-sm space-y-1.5">
          <FormField label="Listed Price (in ₹)" required>
            <TextInput
              type="number"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              placeholder="e.g. 15000000"
            />
          </FormField>
          {listedFmt ? (
            <p className="text-[10px] text-indigo font-bold bg-indigo/5 border border-indigo/10 px-3 py-1.5 rounded-lg w-fit">
              {listedFmt}
              {isRent ? " / mo" : ""}
            </p>
          ) : null}
        </div>

        <div>
          <label className="text-[10px] font-black text-indigo/60 uppercase tracking-widest block mb-3">
            Profile charges (optional)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Monthly Maintenance (₹)"
              hint="Shown under Pricing & Charges on the property profile."
            >
              <TextInput
                type="number"
                value={form.maintenance}
                onChange={(e) => set("maintenance", e.target.value)}
                placeholder="e.g. 3500"
              />
            </FormField>

            {isRent ? (
              <FormField
                label="Security Deposit (₹)"
                hint="Refundable deposit shown to renters on the profile."
              >
                <TextInput
                  type="number"
                  value={form.securityDeposit}
                  onChange={(e) => set("securityDeposit", e.target.value)}
                  placeholder="e.g. 255000"
                />
              </FormField>
            ) : (
              <FormField
                label="Stamp Duty & Registration (₹)"
                hint="Estimated registration cost shown on the sale profile."
              >
                <TextInput
                  type="number"
                  value={form.registrationFees}
                  onChange={(e) => set("registrationFees", e.target.value)}
                  placeholder="e.g. 900000"
                />
              </FormField>
            )}

            {!isRent ? (
              <FormField
                label="GST / Taxes (₹)"
                hint="Optional tax estimate for the property profile."
              >
                <TextInput
                  type="number"
                  value={form.gst}
                  onChange={(e) => set("gst", e.target.value)}
                  placeholder="e.g. 750000"
                />
              </FormField>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
