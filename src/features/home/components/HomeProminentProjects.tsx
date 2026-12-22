"use client";

import React, { useMemo, useRef } from "react";
import { BedDouble, ChevronLeft, ChevronRight, IndianRupee, Star } from "@/lib/icons/lucide";
import { useApp } from "@/context/AppContext";
import { formatIndianCurrency } from "@/lib/format";
import { scrollContainer } from "../lib/scrollContainer";
import { HOME_CARD_RAIL } from "../lib/cardRail";
import { CarouselEdgeFade } from "./CarouselEdgeFade";
import { SoftProfileCard } from "./SoftProfileCard";

export function HomeProminentProjects() {
  const { properties } = useApp();
  const prominentProjectsScrollRef = useRef<HTMLDivElement>(null);

  const projects = useMemo(() => {
    const active = properties.filter((p) => p.status === "Active");
    const featured = active.filter((p) => p.featured);
    const pool = featured.length > 0 ? featured : active;
    return pool.slice(0, 8);
  }, [properties]);

  if (projects.length === 0) return null;

  return (
    <section className="relative py-20 bg-sand/20 border-y border-sand/40 w-full px-6">
      <div className="max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div className="flex flex-col gap-2 text-left">
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
              Prominent projects to explore
            </h2>
            <p className="text-charcoal/55 text-sm font-medium max-w-xl">
              Featured inventory from across the SqftGo catalog.
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => scrollContainer(prominentProjectsScrollRef, "left")}
              className="w-9 h-9 rounded-full bg-white hover:bg-sand border border-sand text-charcoal flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
              title="Scroll Left"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => scrollContainer(prominentProjectsScrollRef, "right")}
              className="w-9 h-9 rounded-full bg-white hover:bg-sand border border-sand text-charcoal flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
              title="Scroll Right"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <CarouselEdgeFade fadeColor="color-mix(in srgb, var(--brand-cream) 80%, #e8e0d4)">
          <div
            ref={prominentProjectsScrollRef}
            className="flex overflow-x-auto gap-5 pb-4 no-scrollbar snap-x snap-mandatory scroll-smooth items-stretch"
          >
            {projects.map((property) => {
              const priceLabel = formatIndianCurrency(
                property.price,
                property.purpose
              );
              const beds =
                (property.bhk ?? 0) > 0 ? `${property.bhk} BHK` : property.type;

              return (
                <div key={property.id} className={HOME_CARD_RAIL}>
                  <SoftProfileCard
                    data={{
                      href: `/property/${property.id}`,
                      name: property.title,
                      role: `${property.ownerName || "SqftGo partner"} · ${property.type}`,
                      location: [property.locality, property.city]
                        .filter(Boolean)
                        .join(", "),
                      image: property.images?.[0] ?? null,
                      stats: [
                        {
                          icon: Star,
                          label: "Status",
                          value: property.featured ? "Featured" : "Active",
                        },
                        { icon: BedDouble, label: "Layout", value: beds },
                        { icon: IndianRupee, label: "Price", value: priceLabel },
                      ],
                      ctaLabel: "View Detail",
                    }}
                  />
                </div>
              );
            })}
          </div>
        </CarouselEdgeFade>
      </div>
    </section>
  );
}
