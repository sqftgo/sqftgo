"use client";

import React, { useMemo, useRef } from "react";
import { useApp } from "@/context/AppContext";
import { PropertyCard } from "@/features/properties/components/PropertyCard";
import { ChevronLeft, ChevronRight } from "@/lib/icons/lucide";
import { scrollContainer } from "../lib/scrollContainer";
import { HOME_CARD_RAIL } from "../lib/cardRail";
import { CarouselEdgeFade } from "./CarouselEdgeFade";

export function HomeNewlyAdded() {
  const { properties } = useApp();
  const newlyAddedScrollRef = useRef<HTMLDivElement>(null);

  const newlyAddedProperties = useMemo(
    () =>
      [...properties]
        .filter((p) => p.status === "Active")
        .sort((a, b) => b.id.localeCompare(a.id))
        .slice(0, 8),
    [properties]
  );

  if (newlyAddedProperties.length === 0) return null;

  return (
    <section className="relative py-20 px-6 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div className="flex flex-col gap-2 text-left">
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
              Newly added properties
            </h2>
            <p className="text-charcoal/55 text-sm font-medium">
              Fresh listings just published in the region.
            </p>
          </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => scrollContainer(newlyAddedScrollRef, "left")}
            className="w-9 h-9 rounded-full bg-white hover:bg-sand border border-sand text-charcoal flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
            title="Scroll Left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => scrollContainer(newlyAddedScrollRef, "right")}
            className="w-9 h-9 rounded-full bg-white hover:bg-sand border border-sand text-charcoal flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
            title="Scroll Right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <CarouselEdgeFade fadeColor="var(--brand-cream)">
        <div
          ref={newlyAddedScrollRef}
          className="flex overflow-x-auto gap-5 pb-4 no-scrollbar snap-x snap-mandatory scroll-smooth items-stretch"
        >
          {newlyAddedProperties.map((property) => (
            <div key={property.id} className={HOME_CARD_RAIL}>
              <PropertyCard property={property} />
            </div>
          ))}
        </div>
      </CarouselEdgeFade>
    </section>
  );
}
