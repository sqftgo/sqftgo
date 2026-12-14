"use client";

import React, { useMemo } from "react";
import {
  Cancel01Icon,
  FilterIcon,
  RefreshCwIcon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";
import { serviceIconFor } from "@/lib/services/service-icons";
import type { DirectoryProfile } from "@/types";

export type ServiceFilterState = {
  city: string;
  query: string;
  category: string; // "all" | category name
  verifiedOnly: boolean;
};

type CategoryOption = {
  name: string;
  title: string;
  icon?: string;
};

type ServiceFilterPanelProps = {
  filters: ServiceFilterState;
  onFilterChange: (next: ServiceFilterState) => void;
  onReset: () => void;
  categories: CategoryOption[];
  /** Profiles already scoped by city (for accurate category counts). */
  scopedProfiles: DirectoryProfile[];
  isOpen?: boolean;
  onClose?: () => void;
};

export function ServiceFilterPanel({
  filters,
  onFilterChange,
  onReset,
  categories,
  scopedProfiles,
  isOpen = true,
  onClose,
}: ServiceFilterPanelProps) {
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of scopedProfiles) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return counts;
  }, [scopedProfiles]);

  /** Only show categories that exist in the current city scope (or all catalog with 0). */
  const visibleCategories = useMemo(() => {
    const withCounts = categories
      .map((c) => ({ ...c, count: categoryCounts.get(c.name) ?? 0 }))
      .filter((c) => c.count > 0 || filters.category === c.name);
    if (withCounts.length > 0) return withCounts;
    return Array.from(categoryCounts.entries())
      .map(([name, count]) => ({ name, title: name, icon: undefined as string | undefined, count }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [categories, categoryCounts, filters.category]);

  return (
    <div
      className={`w-full flex-col bg-white/95 border border-sand rounded-2xl p-6 shadow-md transition-all duration-300 ${
        isOpen ? "flex" : "hidden"
      }`}
    >
      <div className="flex items-center justify-between pb-4 border-b border-sand mb-5">
        <div className="flex items-center gap-2 font-serif font-black text-base text-indigo">
          <HugeIcon icon={FilterIcon} size={18} className="text-terracotta" />
          <span>Filter Services</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 text-xs text-charcoal/60 hover:text-terracotta font-bold transition-colors cursor-pointer border-none bg-transparent"
          >
            <HugeIcon icon={RefreshCwIcon} size={14} />
            <span>Reset</span>
          </button>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-sand/40 text-charcoal/60 md:hidden cursor-pointer border-none bg-transparent"
            >
              <HugeIcon icon={Cancel01Icon} size={16} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-indigo uppercase tracking-wide">
            Service type
          </span>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onFilterChange({ ...filters, category: "all" })}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                filters.category === "all"
                  ? "bg-indigo text-white border-indigo shadow-sm"
                  : "bg-white border-sand text-charcoal/70 hover:border-terracotta/40"
              }`}
            >
              <span>All types</span>
              <span className="text-[10px] font-black tabular-nums">
                {scopedProfiles.length}
              </span>
            </button>
            {visibleCategories.map((cat) => {
              const CatIcon = serviceIconFor(cat.icon || cat.name);
              const selected = filters.category === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() =>
                    onFilterChange({
                      ...filters,
                      category: selected ? "all" : cat.name,
                    })
                  }
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    selected
                      ? "bg-indigo text-white border-indigo shadow-sm"
                      : "bg-white border-sand text-charcoal/70 hover:border-terracotta/40"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <CatIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate text-left">{cat.title}</span>
                  </span>
                  <span className="text-[10px] font-black tabular-nums shrink-0">
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-indigo uppercase tracking-wide">
            Trust
          </span>
          <button
            type="button"
            onClick={() =>
              onFilterChange({
                ...filters,
                verifiedOnly: !filters.verifiedOnly,
              })
            }
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
              filters.verifiedOnly
                ? "bg-terracotta text-white border-terracotta shadow-sm"
                : "bg-white border-sand text-charcoal/70 hover:border-terracotta/40"
            }`}
          >
            <span>Verified only</span>
            <span
              className={`text-[10px] font-black uppercase tracking-wider ${
                filters.verifiedOnly ? "text-white/80" : "text-charcoal/40"
              }`}
            >
              {filters.verifiedOnly ? "On" : "Off"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ServiceFilterPanel;
