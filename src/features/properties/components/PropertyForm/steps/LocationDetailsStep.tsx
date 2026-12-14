"use client";

import { FURNISHING_OPTIONS } from "@/constants";
import CustomSelect from "@/components/ui/CustomSelect";
import { FormField, TextInput } from "@/components/ui/FormField";
import { SearchInput } from "@/components/ui/SearchInput";
import { PropertyLocationFields } from "@/features/maps";
import { useActiveCities } from "@/hooks/useActiveCities";
import { isResidentialPropertyType } from "@/lib/property-listing-accuracy";
import { labelClassName, selectBtnClass } from "../constants";
import type { FormState, SetFormField } from "../types";

type LocationDetailsStepProps = {
  form: FormState;
  set: SetFormField;
};

export function LocationDetailsStep({ form, set }: LocationDetailsStepProps) {
  const { cityOptionsWithoutAll, findLocation, locationsReady } = useActiveCities();

  const latitude = form.latitude !== "" ? Number(form.latitude) : null;
  const longitude = form.longitude !== "" ? Number(form.longitude) : null;
  const residential = isResidentialPropertyType(form.type);
  const pinReady =
    latitude != null &&
    Number.isFinite(latitude) &&
    longitude != null &&
    Number.isFinite(longitude);

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-lg font-serif font-black text-indigo">Location & Details</h2>
        <p className="text-charcoal/50 text-[11px] font-semibold mt-1">
          City, locality, map pin, nearby landmarks, and specs feed the Property Profile map and
          quick facts — pin accuracy is required before publish.
        </p>
      </div>

      <div className="space-y-5 text-left">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="City" required>
            <CustomSelect
              options={cityOptionsWithoutAll}
              value={form.city}
              onChange={(val) => {
                set("city", val);
                const loc = findLocation(val);
                if (loc) {
                  set("state", loc.state);
                }
              }}
              searchable
              placeholder={locationsReady ? "Select city" : "Loading cities…"}
              buttonClassName={selectBtnClass}
            />
          </FormField>

          <FormField label="Locality / Area" required>
            <SearchInput
              value={form.locality}
              onChange={(val) => set("locality", val)}
              placeholder="e.g. Lake Palace Road, Fatehsagar"
              accent="terracotta"
              containerClassName="w-full min-w-0"
            />
          </FormField>
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-widest text-indigo/60">
            Map pin {pinReady ? "· ready" : "· required for publish"}
          </p>
          <PropertyLocationFields
            address={form.formattedAddress || form.locality}
            cityBias={form.city}
            latitude={Number.isFinite(latitude) ? latitude : null}
            longitude={Number.isFinite(longitude) ? longitude : null}
            onAddressChange={(address) => set("formattedAddress", address)}
            onGeoChange={(geo) => {
              set("formattedAddress", geo.formattedAddress);
              set("latitude", geo.latitude != null ? String(geo.latitude) : "");
              set("longitude", geo.longitude != null ? String(geo.longitude) : "");
              set("placeId", geo.placeId || "");
              set("pinAdjusted", geo.pinAdjusted);
              if (geo.locality && !form.locality.trim()) {
                set("locality", geo.locality);
              }
              if (geo.city) {
                const match = findLocation(geo.city);
                if (match) set("city", match.city);
              }
              if (geo.state) set("state", geo.state);
              if (geo.country) set("country", geo.country);
            }}
          />
          {!pinReady ? (
            <p className="text-[10px] font-semibold text-terracotta">
              Search an address or drag the pin so the Property Profile map matches the real site.
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField label="State">
            <TextInput
              value={form.state}
              onChange={(e) => set("state", e.target.value)}
              placeholder="e.g. Rajasthan"
            />
          </FormField>

          <FormField label="Area (sq.ft.)" required hint="Shown in profile quick facts and /sq.ft. rate.">
            <TextInput
              type="number"
              value={form.size}
              onChange={(e) => set("size", e.target.value)}
              placeholder="e.g. 2400"
            />
          </FormField>

          <FormField label="Furnishing" required>
            <CustomSelect
              options={[...FURNISHING_OPTIONS].map((f) => ({ label: f, value: f }))}
              value={form.furnished}
              onChange={(val) => set("furnished", val)}
              buttonClassName={selectBtnClass}
            />
          </FormField>
        </div>

        <div>
          <label className="text-[10px] font-black text-indigo/60 uppercase tracking-widest block mb-3">
            Nearby landmarks
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Hospital" required hint="Closest hospital or medical facility.">
              <TextInput
                value={form.nearbyHospital}
                onChange={(e) => set("nearbyHospital", e.target.value)}
                placeholder="e.g. GBH American Hospital, 2 km"
              />
            </FormField>
            <FormField label="School" required hint="Closest school or academy.">
              <TextInput
                value={form.nearbySchool}
                onChange={(e) => set("nearbySchool", e.target.value)}
                placeholder="e.g. Seedling Public School, 1 km"
              />
            </FormField>
            <FormField label="Transportation" required hint="Closest bus, railway, or highway access.">
              <TextInput
                value={form.nearbyTransportation}
                onChange={(e) => set("nearbyTransportation", e.target.value)}
                placeholder="e.g. Udaipur City Bus Stand, 3 km"
              />
            </FormField>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black text-indigo/60 uppercase tracking-widest block mb-3">
            Specification details
            {residential ? " (BHK & bathrooms required for this type)" : ""}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-sand/10 border border-indigo/5 p-4 rounded-2xl">
            {(
              [
                ["bhk", residential ? "BHK *" : "BHK", "3"],
                ["bathrooms", residential ? "Bathrooms *" : "Bathrooms", "2"],
                ["parking", "Parking", "2"],
                ["yearBuilt", "Year Built", "2020"],
              ] as const
            ).map(([key, label, ph]) => (
              <div key={key} className="flex flex-col gap-1.5 text-left">
                <label className={labelClassName}>{label}</label>
                <input
                  type="number"
                  value={form[key]}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder={`e.g. ${ph}`}
                  className="w-full bg-white border border-indigo/10 text-charcoal text-xs font-semibold px-3 py-2.5 rounded-xl focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
