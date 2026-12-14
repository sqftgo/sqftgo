"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowDown01Icon,
  ArrowRight01Icon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";
import { PageHero, PageHeroStat } from "@/components/layout/PageHero";
import { trackDestinationEvent } from "../analytics";

interface DestinationHeroProps {
  totalDestinations: number;
  totalProperties: number;
  totalWeddingHotspots: number;
  avgGrowthScore?: string;
}

export default function DestinationHero({
  totalDestinations,
  totalProperties,
  totalWeddingHotspots,
}: DestinationHeroProps) {
  const scrollToCatalog = () => {
    trackDestinationEvent("destinations_browse_click");
    document.getElementById("destination-catalog")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <PageHero
      backgroundSrc="/DestinationHero.png"
      backgroundAlt="Heritage destinations across Bharat"
      footer={
        <>
          <PageHeroStat value={totalDestinations} label="Active Cities" />
          <PageHeroStat value={totalProperties} label="Live Listings" />
          <PageHeroStat value={totalWeddingHotspots} label="Wedding Inventory" />
          <PageHeroStat value="Guides" label="City Playbooks" />
        </>
      }
    >
      <div className="flex flex-col items-center gap-2 text-center pt-10 md:pt-14">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-black tracking-tight leading-tight text-white max-w-3xl">
          <span className="text-terracotta">believe</span> in every city
        </h1>
        <p className="text-white/80 text-sm sm:text-base md:text-lg font-medium max-w-2xl leading-relaxed">
          Royal markets, wedding inventory, and live listings — open a city guide to explore
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-xl">
        <button
          type="button"
          onClick={scrollToCatalog}
          className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-terracotta hover:bg-terracotta-hover text-white text-xs font-extrabold uppercase tracking-[0.1em] shadow-[0_8px_24px_rgba(201,91,60,0.35)] transition-all cursor-pointer active:scale-[0.99]"
        >
          Browse destinations
          <HugeIcon icon={ArrowDown01Icon} size={16} />
        </button>
        <Link
          href="/listings"
          className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full border border-white/25 bg-white/10 text-white text-xs font-extrabold uppercase tracking-[0.1em] hover:bg-white/15 transition-all backdrop-blur-sm"
        >
          Open marketplace
          <HugeIcon icon={ArrowRight01Icon} size={16} />
        </Link>
      </div>
    </PageHero>
  );
}
