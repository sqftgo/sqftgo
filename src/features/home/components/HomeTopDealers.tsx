"use client";

import React, { useMemo, useRef } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { isDealerCategory } from "@/features/dealers";
import { ArrowRight, ChevronLeft, ChevronRight } from "@/lib/icons/lucide";
import { scrollContainer } from "../lib/scrollContainer";
import { HOME_CARD_RAIL } from "../lib/cardRail";
import { CarouselEdgeFade } from "./CarouselEdgeFade";
import { DealerProfileCard } from "./DealerProfileCard";

export function HomeTopDealers() {
  const { directoryProfiles, selectedCity } = useApp();
  const scrollRef = useRef<HTMLDivElement>(null);

  const dealers = useMemo(() => {
    const pool = directoryProfiles.filter((p) => isDealerCategory(p.category));
    const verified = pool.filter((p) => p.verificationStatus === "verified");
    const ranked = (verified.length > 0 ? verified : pool).slice();
    ranked.sort((a, b) => {
      const aScore = (a.listingsCount ?? 0) + (a.reviewCount ?? 0) * 2;
      const bScore = (b.listingsCount ?? 0) + (b.reviewCount ?? 0) * 2;
      return bScore - aScore;
    });
    return ranked.slice(0, 8);
  }, [directoryProfiles]);

  if (dealers.length === 0) return null;

  return (
    <section className="relative py-20 bg-sand/20 border-y border-sand/40 w-full px-6">
      <div className="max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div className="flex flex-col gap-2 text-left">
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
              Top dealers
            </h2>
            <p className="text-charcoal/55 text-sm font-medium max-w-xl">
              Brokers, consultants, and developers
              {selectedCity ? ` near ${selectedCity}` : " across Bharat"}.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dealers"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-indigo hover:text-terracotta transition-colors"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <div className="hidden sm:flex items-center gap-2">
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => scrollContainer(scrollRef, "left")}
                className="w-9 h-9 rounded-full bg-white hover:bg-sand border border-sand text-charcoal flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
                title="Scroll Left"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => scrollContainer(scrollRef, "right")}
                className="w-9 h-9 rounded-full bg-white hover:bg-sand border border-sand text-charcoal flex items-center justify-center shadow-sm cursor-pointer active:scale-95 transition-transform"
                title="Scroll Right"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <CarouselEdgeFade fadeColor="color-mix(in srgb, var(--brand-cream) 80%, #e8e0d4)">
          <div
            ref={scrollRef}
            className="flex overflow-x-auto gap-5 pb-4 no-scrollbar snap-x snap-mandatory scroll-smooth items-stretch"
          >
            {dealers.map((profile) => (
              <div key={profile.id} className={HOME_CARD_RAIL}>
                <DealerProfileCard profile={profile} />
              </div>
            ))}
          </div>
        </CarouselEdgeFade>
      </div>
    </section>
  );
}
