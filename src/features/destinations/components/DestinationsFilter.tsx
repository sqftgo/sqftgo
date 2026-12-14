"use client";

import React from "react";

interface DestinationsFilterProps {
  tags: string[];
  activeFilter: string;
  setActiveFilter: (filter: string) => void;
  tagStats: { [key: string]: { cities: number; listings: number } };
}

export default function DestinationsFilter({
  tags,
  activeFilter,
  setActiveFilter,
  tagStats,
}: DestinationsFilterProps) {
  return (
    <div className="flex flex-col gap-4 mb-8">
      <div>
        <h2 className="font-serif font-black text-2xl md:text-3xl text-charcoal tracking-tight">
          Choose a market
        </h2>
        <p className="mt-1.5 text-sm text-charcoal/55 font-medium max-w-[52ch]">
          Pick a region, refine if needed, then open a city guide for venues and live listings.
        </p>
      </div>

      <div
        className="flex items-center gap-2 overflow-x-auto max-w-full no-scrollbar py-1"
        role="tablist"
        aria-label="Destination regions"
      >
        {tags.map((tag) => {
          const isActive = activeFilter === tag;
          const stats = tagStats[tag];
          return (
            <button
              key={tag}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(tag)}
              className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 ${
                isActive
                  ? "bg-indigo text-white shadow-sm"
                  : "bg-white border border-sand text-charcoal/70 hover:border-indigo/30 hover:text-indigo"
              }`}
              suppressHydrationWarning
            >
              <span>{tag}</span>
              <span
                className={`tabular-nums text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                  isActive ? "bg-white/15 text-white" : "bg-sand/80 text-charcoal/50"
                }`}
              >
                {stats ? stats.cities : 0}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
