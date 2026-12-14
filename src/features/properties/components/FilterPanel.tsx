"use client";

import React, { useMemo, useState } from "react";
import {
  Cancel01Icon,
  FilterIcon,
  RefreshCwIcon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";
import CustomSelect from "@/components/ui/CustomSelect";
import { useApp } from "@/context/AppContext";
import {
  PROPERTY_TYPES,
  BHK_OPTIONS,
  AMENITIES as AMENITY_FALLBACK,
} from "@/constants";
import { useBudgetPriceOptions } from "@/features/admin";
import { useActiveCities } from "@/hooks/useActiveCities";
import { isAllBharatCity } from "@/constants/cities";
import type { Property } from "@/types";
import type {
  ListingFilter,
  ListingFilterExtra,
  ListingFilterRangeValue,
} from "@/types/listing-filter";
import { isCustomListingFilterKind } from "@/types/listing-filter";
import { isListingFilterOn } from "@/lib/listing-filters/defaults";
import { PriceRangeFilter } from "./PriceRangeFilter";

const AMENITY_PREVIEW_COUNT = 8;

export interface FilterState {
  city: string;
  locality: string;
  purpose: "all" | "buy" | "sell" | "rent" | "lease";
  type: string;
  bhk: string[]; // e.g. ["1", "2", "3"]
  furnishing: string[]; // e.g. ["Furnished", "Semi-Furnished", "Unfurnished"]
  minPrice: string;
  maxPrice: string;
  reraApprovedOnly?: boolean;
  featuredOnly?: boolean;
  minSize?: string;
  maxSize?: string;
  selectedAmenities?: string[];
  extra?: ListingFilterExtra;
}

interface FilterPanelProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onReset: () => void;
  isOpen?: boolean;
  onClose?: () => void;
  showBasicFilters?: boolean;
  listingFilters?: ListingFilter[];
  /** Active listings used to show only amenities that exist for the current scope. */
  properties?: Property[];
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  onFilterChange,
  onReset,
  isOpen = true,
  onClose,
  showBasicFilters = true,
  listingFilters = [],
  properties = [],
}) => {
  const { categories, amenities } = useApp();
  const { cityOptions } = useActiveCities();
  const budgetOptions = useBudgetPriceOptions();
  const [showAllAmenities, setShowAllAmenities] = useState(false);

  const typeOptions = useMemo(() => {
    const live = categories.filter((c) => c.active).map((c) => c.name);
    const types = live.length > 0 ? live : [...PROPERTY_TYPES];
    return [{ label: "All Types", value: "any" }, ...types.map((t) => ({ label: t, value: t }))];
  }, [categories]);

  const catalogAmenityNames = useMemo(() => {
    const live = amenities
      .filter((a) => a.active)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map((a) => a.name);
    return live.length > 0 ? live : [...AMENITY_FALLBACK];
  }, [amenities]);

  /** Amenities present on listings for city / purpose / type — not the full catalog. */
  const amenityFacets = useMemo(() => {
    const saleModes = new Set(["buy", "sell"]);
    const scoped = properties.filter((p) => {
      if (p.status !== "Active") return false;
      if (
        filters.city &&
        !isAllBharatCity(filters.city) &&
        p.city.toLowerCase() !== filters.city.toLowerCase()
      ) {
        return false;
      }
      if (filters.purpose !== "all") {
        const isSaleFilter = saleModes.has(filters.purpose);
        if (isSaleFilter) {
          if (!saleModes.has(p.purpose)) return false;
        } else if (p.purpose !== filters.purpose) {
          return false;
        }
      }
      if (filters.type !== "any" && p.type !== filters.type) return false;
      return true;
    });

    const counts = new Map<string, number>();
    const canonical = new Map<string, string>();
    for (const name of catalogAmenityNames) {
      canonical.set(name.toLowerCase(), name);
    }

    for (const p of scoped) {
      const seen = new Set<string>();
      for (const raw of p.amenities ?? []) {
        const key = raw.trim().toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const label = canonical.get(key) ?? raw.trim();
        if (!canonical.has(key) && catalogAmenityNames.length > 0) {
          // Prefer catalog names; skip unknown one-offs unless catalog is empty fallback.
          continue;
        }
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }

    const selected = filters.selectedAmenities ?? [];
    for (const sel of selected) {
      if (!counts.has(sel)) counts.set(sel, 0);
    }

    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        const aSel = selected.includes(a.name) ? 1 : 0;
        const bSel = selected.includes(b.name) ? 1 : 0;
        if (aSel !== bSel) return bSel - aSel;
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name);
      });
  }, [
    catalogAmenityNames,
    filters.city,
    filters.purpose,
    filters.selectedAmenities,
    filters.type,
    properties,
  ]);

  const filterOn = (key: string) =>
    listingFilters.length === 0 ? true : isListingFilterOn(listingFilters, key);

  const bhkChoices = useMemo(() => {
    const def = listingFilters.find((f) => f.key === "bhk");
    if (def?.options?.length) return def.options;
    return BHK_OPTIONS.map((v) => ({ label: `${v} BHK`, value: v }));
  }, [listingFilters]);

  const furnishingChoices = useMemo(() => {
    const def = listingFilters.find((f) => f.key === "furnishing");
    if (def?.options?.length) return def.options.map((o) => o.value);
    return ["Furnished", "Semi-Furnished", "Unfurnished"];
  }, [listingFilters]);

  const customFilters = useMemo(
    () => listingFilters.filter((f) => f.active && isCustomListingFilterKind(f.kind)),
    [listingFilters]
  );

  const setExtra = (
    key: string,
    value: string | string[] | boolean | ListingFilterRangeValue
  ) => {
    onFilterChange({
      ...filters,
      extra: { ...(filters.extra ?? {}), [key]: value },
    });
  };

  const handlePurposeChange = (purpose: "all" | "buy" | "sell" | "rent" | "lease") => {
    onFilterChange({ ...filters, purpose, minPrice: "", maxPrice: "" });
  };

  const handleCityChange = (city: string) => {
    onFilterChange({ ...filters, city });
  };

  const handleLocalityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filters, locality: e.target.value });
  };

  const handleTypeChange = (type: string) => {
    onFilterChange({ ...filters, type });
  };

  const handleBhkToggle = (bhkVal: string) => {
    const nextBhk = filters.bhk.includes(bhkVal)
      ? filters.bhk.filter((b) => b !== bhkVal)
      : [...filters.bhk, bhkVal];
    onFilterChange({ ...filters, bhk: nextBhk });
  };

  const handleFurnishingToggle = (furnishingVal: string) => {
    const nextFurnishing = filters.furnishing.includes(furnishingVal)
      ? filters.furnishing.filter((f) => f !== furnishingVal)
      : [...filters.furnishing, furnishingVal];
    onFilterChange({ ...filters, furnishing: nextFurnishing });
  };

  const handleToggleRera = () => {
    onFilterChange({ ...filters, reraApprovedOnly: !filters.reraApprovedOnly });
  };

  const handleToggleFeatured = () => {
    onFilterChange({ ...filters, featuredOnly: !filters.featuredOnly });
  };

  const priceBounds = useMemo(() => {
    const isRent = filters.purpose === "rent" || filters.purpose === "lease";
    const maxs = (isRent ? budgetOptions.rentMax : budgetOptions.buyMax)
      .map((o) => Number(o.value))
      .filter((n) => Number.isFinite(n) && n > 0);
    const floor = 0;
    const ceil = maxs.length ? Math.max(...maxs) : isRent ? 200000 : 150000000;
    // Rent/lease: ₹0, ₹500, ₹1,000…  Buy/sell: ₹0, ₹50,000, ₹1 Lakh…
    const step = isRent ? 500 : 50000;
    return { floor, ceil, step };
  }, [budgetOptions, filters.purpose]);

  const handleAmenityToggle = (amenity: string) => {
    const current = filters.selectedAmenities || [];
    const nextAmenities = current.includes(amenity)
      ? current.filter((a) => a !== amenity)
      : [...current, amenity];
    onFilterChange({ ...filters, selectedAmenities: nextAmenities });
  };

  const showSpecs = filters.type !== "Industrial Plot" && filters.type !== "Agricultural Land";

  return (
    <div
      className={`w-full flex-col bg-white/95 border border-sand rounded-2xl p-6 shadow-md transition-all duration-300 ${
        isOpen ? "flex" : "hidden"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-sand mb-5">
        <div className="flex items-center gap-2 font-serif font-black text-base text-indigo">
          <HugeIcon icon={FilterIcon} size={18} className="text-terracotta" />
          <span>Filter Properties</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onReset}
            className="flex items-center gap-1 text-xs text-charcoal/60 hover:text-terracotta font-bold transition-colors"
          >
            <HugeIcon icon={RefreshCwIcon} size={14} />
            <span>Reset</span>
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-sand/40 text-charcoal/60 md:hidden"
            >
              <HugeIcon icon={Cancel01Icon} size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {showBasicFilters && (
          <>
            {/* Purpose: Buy vs Sell vs Rent vs Lease */}
            {filterOn("purpose") ? (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-indigo uppercase tracking-wide">Purpose</span>
              <div className="grid grid-cols-5 gap-1 bg-sand/35 border border-sand/60 p-1 rounded-xl">
                {(["all", "buy", "sell", "rent", "lease"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePurposeChange(p)}
                    className={`py-1.5 text-[10px] font-bold rounded-lg transition-all duration-150 ${
                      filters.purpose === p
                        ? "bg-white text-terracotta shadow-sm border border-sand"
                        : "text-charcoal/60 hover:text-charcoal"
                    }`}
                  >
                    {p === "all" ? "All" : p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            ) : null}

            {/* City Select */}
            {filterOn("city") ? (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-indigo uppercase tracking-wide">City</span>
              <CustomSelect
                options={cityOptions}
                value={filters.city}
                onChange={handleCityChange}
                searchable
                className="w-full"
                buttonClassName="bg-white border border-sand text-charcoal rounded-xl px-3 py-2.5 text-sm font-semibold hover:border-terracotta transition-colors"
              />
            </div>
            ) : null}

            {/* Locality Input */}
            {filterOn("locality") ? (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-indigo uppercase tracking-wide">Locality</span>
              <input
                type="text"
                value={filters.locality}
                onChange={handleLocalityChange}
                placeholder="Search locality (e.g. Fateh Sagar)"
                className="w-full bg-white border border-sand text-charcoal rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta transition-colors"
              />
            </div>
            ) : null}

            {/* Property Type */}
            {filterOn("type") ? (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-indigo uppercase tracking-wide">Property Type</span>
              <CustomSelect
                options={typeOptions}
                value={filters.type}
                onChange={handleTypeChange}
                className="w-full"
                buttonClassName="bg-white border border-sand text-charcoal rounded-xl px-3 py-2.5 text-sm font-semibold hover:border-terracotta transition-colors"
              />
            </div>
            ) : null}
          </>
        )}

        {/* BHK Selector */}
        {showSpecs && filterOn("bhk") && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-indigo uppercase tracking-wide">
              {listingFilters.find((f) => f.key === "bhk")?.label || "BHK Size"}
            </span>
            <div className="flex flex-wrap gap-2">
              {bhkChoices.map((opt) => {
                const selected = filters.bhk.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleBhkToggle(opt.value)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all duration-150 ${
                      selected
                        ? "bg-terracotta border-terracotta text-white shadow-sm"
                        : "bg-white border-sand text-charcoal hover:border-terracotta/40"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Amazon-style price range — always in the left / more-filters panel */}
        {filterOn("price") ? (
          <PriceRangeFilter
            minPrice={filters.minPrice}
            maxPrice={filters.maxPrice}
            rangeMin={priceBounds.floor}
            rangeMax={priceBounds.ceil}
            step={priceBounds.step}
            label={
              listingFilters.find((f) => f.key === "price")?.label ||
              (filters.purpose === "rent" || filters.purpose === "lease"
                ? "Monthly rent / lease"
                : "Price")
            }
            onChange={(min, max) =>
              onFilterChange({ ...filters, minPrice: min, maxPrice: max })
            }
          />
        ) : null}

        {/* Verification & Curations Status */}
        {(filterOn("rera") || filterOn("featured")) && (
        <div className="flex flex-col gap-2.5 pt-4 border-t border-sand">
          <span className="text-xs font-bold text-indigo uppercase tracking-wide">Verification & Curation</span>
          <div className="flex flex-col gap-2.5">
            {filterOn("rera") ? (
            <label className="flex items-center gap-2.5 text-xs font-bold text-charcoal/80 cursor-pointer">
              <input
                type="checkbox"
                checked={!!filters.reraApprovedOnly}
                onChange={handleToggleRera}
                className="rounded accent-terracotta text-terracotta focus:ring-terracotta w-4.5 h-4.5 cursor-pointer"
              />
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>{listingFilters.find((f) => f.key === "rera")?.label || "RERA Registered Only"}</span>
              </span>
            </label>
            ) : null}
            {filterOn("featured") ? (
            <label className="flex items-center gap-2.5 text-xs font-bold text-charcoal/80 cursor-pointer">
              <input
                type="checkbox"
                checked={!!filters.featuredOnly}
                onChange={handleToggleFeatured}
                className="rounded accent-terracotta text-terracotta focus:ring-terracotta w-4.5 h-4.5 cursor-pointer"
              />
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                <span>{listingFilters.find((f) => f.key === "featured")?.label || "Featured Collection Only"}</span>
              </span>
            </label>
            ) : null}
          </div>
        </div>
        )}

        {/* Furnishing Status */}
        {showSpecs && filterOn("furnishing") && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-indigo uppercase tracking-wide">Furnishing</span>
            <div className="flex flex-col gap-2">
              {furnishingChoices.map((fVal) => {
                const selected = filters.furnishing.includes(fVal);
                return (
                  <label
                    key={fVal}
                    className="flex items-center gap-2 text-sm text-charcoal/80 font-semibold cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => handleFurnishingToggle(fVal)}
                      className="rounded accent-terracotta text-terracotta focus:ring-terracotta w-4 h-4 cursor-pointer"
                    />
                    <span>{fVal}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Amenities — only those available in the current city / purpose / type scope */}
        {filterOn("amenities") && amenityFacets.length > 0 ? (
          <div className="flex flex-col gap-2 pt-4 border-t border-sand">
            <span className="text-xs font-bold text-indigo uppercase tracking-wide">
              {listingFilters.find((f) => f.key === "amenities")?.label || "Amenities"}
            </span>
            <div className="flex flex-col gap-2">
              {(showAllAmenities
                ? amenityFacets
                : amenityFacets.slice(0, AMENITY_PREVIEW_COUNT)
              ).map(({ name, count }) => {
                const selected = (filters.selectedAmenities || []).includes(name);
                return (
                  <label
                    key={name}
                    className="flex items-center justify-between gap-2 text-xs text-charcoal/80 font-semibold cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => handleAmenityToggle(name)}
                        className="rounded accent-terracotta text-terracotta focus:ring-terracotta w-4 h-4 cursor-pointer shrink-0"
                      />
                      <span className="truncate">{name}</span>
                    </span>
                    <span className="tabular-nums text-[10px] font-bold text-charcoal/35 shrink-0">
                      {count}
                    </span>
                  </label>
                );
              })}
            </div>
            {amenityFacets.length > AMENITY_PREVIEW_COUNT ? (
              <button
                type="button"
                onClick={() => setShowAllAmenities((v) => !v)}
                className="self-start text-[11px] font-bold text-terracotta hover:text-terracotta-hover cursor-pointer"
              >
                {showAllAmenities
                  ? "Show less"
                  : `Show ${amenityFacets.length - AMENITY_PREVIEW_COUNT} more`}
              </button>
            ) : null}
          </div>
        ) : null}

        {customFilters.map((def) => {
          const extraVal = filters.extra?.[def.key];
          if (def.kind === "toggle" || def.kind === "boolean") {
            return (
              <label
                key={def.id}
                className="flex items-center gap-2.5 text-xs font-bold text-charcoal/80 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(extraVal)}
                  onChange={() => setExtra(def.key, !extraVal)}
                  className="rounded accent-terracotta text-terracotta focus:ring-terracotta w-4.5 h-4.5 cursor-pointer"
                />
                <span>{def.label}</span>
              </label>
            );
          }
          if (def.kind === "multi" || def.kind === "checkbox") {
            const selected = Array.isArray(extraVal) ? extraVal : [];
            return (
              <div key={def.id} className="flex flex-col gap-2">
                <span className="text-xs font-bold text-indigo uppercase tracking-wide">{def.label}</span>
                <div className="flex flex-wrap gap-2">
                  {def.options.map((opt) => {
                    const isSel = selected.includes(opt.value);
                    return (
                      <label
                        key={opt.value}
                        className={
                          def.kind === "checkbox"
                            ? "flex items-center gap-2 text-xs text-charcoal/80 font-semibold cursor-pointer"
                            : undefined
                        }
                      >
                        {def.kind === "checkbox" ? (
                          <>
                            <input
                              type="checkbox"
                              checked={isSel}
                              onChange={() => {
                                const next = isSel
                                  ? selected.filter((v) => v !== opt.value)
                                  : [...selected, opt.value];
                                setExtra(def.key, next);
                              }}
                              className="rounded accent-terracotta text-terracotta focus:ring-terracotta w-4 h-4 cursor-pointer"
                            />
                            <span>{opt.label}</span>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const next = isSel
                                ? selected.filter((v) => v !== opt.value)
                                : [...selected, opt.value];
                              setExtra(def.key, next);
                            }}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all duration-150 ${
                              isSel
                                ? "bg-terracotta border-terracotta text-white shadow-sm"
                                : "bg-white border-sand text-charcoal hover:border-terracotta/40"
                            }`}
                          >
                            {opt.label}
                          </button>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          }
          if (def.kind === "dropdown") {
            const value = typeof extraVal === "string" ? extraVal : "";
            return (
              <div key={def.id} className="flex flex-col gap-2">
                <span className="text-xs font-bold text-indigo uppercase tracking-wide">{def.label}</span>
                <CustomSelect
                  options={[
                    { label: `Any ${def.label}`, value: "" },
                    ...def.options,
                  ]}
                  value={value}
                  onChange={(v) => setExtra(def.key, v)}
                />
              </div>
            );
          }
          if (def.kind === "range") {
            const range =
              extraVal && typeof extraVal === "object" && !Array.isArray(extraVal)
                ? (extraVal as ListingFilterRangeValue)
                : { min: "", max: "" };
            return (
              <div key={def.id} className="flex flex-col gap-2">
                <span className="text-xs font-bold text-indigo uppercase tracking-wide">{def.label}</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={range.min ?? ""}
                    onChange={(e) =>
                      setExtra(def.key, { ...range, min: e.target.value })
                    }
                    placeholder="Min"
                    className="w-full bg-white border border-sand text-charcoal rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta transition-colors"
                  />
                  <input
                    type="number"
                    value={range.max ?? ""}
                    onChange={(e) =>
                      setExtra(def.key, { ...range, max: e.target.value })
                    }
                    placeholder="Max"
                    className="w-full bg-white border border-sand text-charcoal rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta transition-colors"
                  />
                </div>
              </div>
            );
          }
          if (def.kind === "number" || def.kind === "date") {
            return (
              <div key={def.id} className="flex flex-col gap-2">
                <span className="text-xs font-bold text-indigo uppercase tracking-wide">{def.label}</span>
                <input
                  type={def.kind === "date" ? "date" : "number"}
                  value={typeof extraVal === "string" ? extraVal : ""}
                  onChange={(e) => setExtra(def.key, e.target.value)}
                  placeholder={def.label}
                  className="w-full bg-white border border-sand text-charcoal rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta transition-colors"
                />
              </div>
            );
          }
          return (
            <div key={def.id} className="flex flex-col gap-2">
              <span className="text-xs font-bold text-indigo uppercase tracking-wide">{def.label}</span>
              <input
                type="text"
                value={typeof extraVal === "string" ? extraVal : ""}
                onChange={(e) => setExtra(def.key, e.target.value)}
                placeholder={`Search ${def.label.toLowerCase()}`}
                className="w-full bg-white border border-sand text-charcoal rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta transition-colors"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default FilterPanel;
