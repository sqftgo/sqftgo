"use client";

import React from "react";
import { MapPin } from "@/lib/icons/lucide";
import CustomSelect from "@/components/ui/CustomSelect";
import { useActiveCities } from "@/hooks/useActiveCities";

type AuthCitySelectProps = {
  cityId: string;
  onChange: (cityId: string, cityName: string) => void;
  disabled?: boolean;
  required?: boolean;
  label?: string;
};

export function AuthCitySelect({
  cityId,
  onChange,
  disabled,
  required,
  label = "City",
}: AuthCitySelectProps) {
  const { activeLocations, locationsReady } = useActiveCities();

  const options = activeLocations.map((loc) => ({
    label: loc.state ? `${loc.city}, ${loc.state}` : loc.city,
    value: loc.id,
  }));

  if (!locationsReady) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold tracking-wide text-charcoal/55">{label}</span>
        <div className="w-full rounded-xl border border-sand/80 bg-white/80 px-4 py-3.5 text-sm text-charcoal/40 shadow-[var(--shadow-card-inset)]">
          Loading cities…
        </div>
      </div>
    );
  }

  if (options.length === 0) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold tracking-wide text-charcoal/55">{label}</span>
        <div className="w-full rounded-xl border border-rose-200/80 bg-rose-50 px-4 py-3.5 text-[12px] font-semibold text-rose-700">
          No cities available. Ask an admin to activate locations.
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-bold tracking-wide text-charcoal/55">
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </label>
      <div className="relative">
        <CustomSelect
          searchable
          accent="indigo"
          options={options}
          value={cityId}
          placeholder="Search city"
          onChange={(id) => {
            const loc = activeLocations.find((l) => l.id === id);
            onChange(id, loc?.city ?? "");
          }}
          buttonClassName={`w-full rounded-xl border border-sand/80 bg-white/80 py-3.5 pl-11 pr-10 text-left text-sm font-semibold text-charcoal shadow-[var(--shadow-card-inset)] focus:outline-none focus:border-indigo/50 focus:ring-2 focus:ring-indigo/15 ${
            disabled ? "opacity-50 pointer-events-none" : ""
          }`}
        />
        <MapPin className="pointer-events-none absolute top-1/2 left-3.5 z-10 h-4 w-4 -translate-y-1/2 text-charcoal/35" />
      </div>
    </div>
  );
}
