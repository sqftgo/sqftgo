"use client";

import { PROPERTY_TYPES } from "@/constants";
import CustomSelect from "@/components/ui/CustomSelect";
import { FormField, TextInput, TextArea } from "@/components/ui/FormField";
import { PURPOSES, selectBtnClass } from "../constants";
import type { FormState, SetFormField } from "../types";

type BasicInfoStepProps = {
  form: FormState;
  set: SetFormField;
  /** Live category names from /api/categories — keeps type filters Firecrawl-accurate. */
  typeOptions?: string[];
};

export function BasicInfoStep({ form, set, typeOptions }: BasicInfoStepProps) {
  const types =
    typeOptions && typeOptions.length > 0 ? typeOptions : [...PROPERTY_TYPES];

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-lg font-serif font-black text-indigo">Basic Information</h2>
        <p className="text-charcoal/50 text-[11px] font-semibold mt-1">
          These fields become the Property Profile headline, badges, About copy, and RERA strip.
        </p>
      </div>

      <div className="space-y-4 text-left">
        <FormField
          label="Property Title"
          required
          hint="Shown as the H1 on the public Property Profile."
        >
          <TextInput
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Ultra Luxury Lake-Facing Villa"
          />
        </FormField>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            label="Property Type"
            required
            hint="Must match an active category (exact name for search / Firecrawl filters)."
          >
            <CustomSelect
              options={types.map((t) => ({ label: t, value: t }))}
              value={form.type}
              onChange={(val) => set("type", val)}
              buttonClassName={selectBtnClass}
            />
          </FormField>

          <FormField
            label="Listing Purpose"
            required
            hint="Sale listings use sell so public search and Firecrawl stay aligned."
          >
            <CustomSelect
              options={PURPOSES}
              value={form.purpose === "buy" ? "sell" : form.purpose}
              onChange={(val) => set("purpose", val)}
              buttonClassName={selectBtnClass}
            />
          </FormField>
        </div>

        <FormField
          label="Description"
          required
          hint="Appears under About this Property — use real facts, not placeholders."
        >
          <TextArea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={5}
            placeholder="Describe the property, architecture, ventilation, location perks, and design details..."
          />
        </FormField>

        <FormField
          label="RERA ID (Optional)"
          hint="When set, the Property Profile shows a RERA badge with this exact ID."
        >
          <TextInput
            value={form.reraId}
            onChange={(e) => set("reraId", e.target.value)}
            placeholder="e.g. RAJ/RERA/P/2023/1204"
          />
        </FormField>
      </div>
    </div>
  );
}
