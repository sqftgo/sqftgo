"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { isAllBharatCity } from "@/constants/cities";
import { isDealerCategory } from "@/features/dealers";
import { DealerProfileCard } from "@/features/home/components/DealerProfileCard";
import { PageHero, PageHeroStat } from "@/components/layout/PageHero";
import {
  ArrowRight01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";

export default function DealersPage() {
  const { directoryProfiles, directoryProfilesReady, selectedCity } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  /** null = no category chip selected (show all dealers for the city). */
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const dealerProfiles = directoryProfiles.filter((p) =>
    isDealerCategory(p.category)
  );

  const categories = Array.from(new Set(dealerProfiles.map((p) => p.category)));

  const cityDealers = dealerProfiles.filter(
    (profile) =>
      isAllBharatCity(selectedCity) ||
      profile.city.toLowerCase() === selectedCity.toLowerCase()
  );

  const filteredProfiles = cityDealers.filter((profile) => {
    const matchesSearch =
      profile.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.firmName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.ownerName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || profile.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const verifiedCount = cityDealers.filter(
    (p) => p.verificationStatus === "verified"
  ).length;

  return (
    <main className="min-h-[100dvh] bg-cream pb-24">
      <PageHero
        backgroundSrc="/indian_heritage_hero_bg.png"
        backgroundAlt="Trusted real estate dealers across Bharat"
        footer={
          <>
            <PageHeroStat value={cityDealers.length || "—"} label="Dealers Nearby" />
            <PageHeroStat value={verifiedCount || "—"} label="Verified Partners" />
            <PageHeroStat value={categories.length || "—"} label="Specialties" />
            <PageHeroStat value="Directory" label="Live Profiles" />
          </>
        }
      >
        <div className="flex flex-col items-center gap-2 text-center pt-10 md:pt-14">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-black tracking-tight leading-tight text-white max-w-3xl">
            <span className="text-terracotta">believe</span> in trusted brokers
          </h1>
          <p className="text-white/80 text-sm sm:text-base md:text-lg font-medium max-w-2xl leading-relaxed">
            {isAllBharatCity(selectedCity)
              ? "Connect with verified agents, consultants, and developers across Bharat"
              : `Top dealers ready to guide your next move in ${selectedCity}`}
          </p>
        </div>

        <div className="w-full max-w-5xl relative z-20">
          {categories.length > 0 ? (
            <div className="flex items-center gap-1 sm:gap-2 px-1 mb-3 overflow-x-auto scrollbar-none justify-center sm:justify-start">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className={`shrink-0 text-xs sm:text-sm font-bold uppercase tracking-[0.1em] px-4 py-2 rounded-full transition-colors duration-200 cursor-pointer border-none ${
                  selectedCategory === null
                    ? "bg-white text-indigo shadow-md"
                    : "bg-white/10 text-white/75 hover:bg-white/20 hover:text-white backdrop-blur-sm"
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) => (prev === cat ? null : cat))
                  }
                  className={`shrink-0 text-xs sm:text-sm font-bold uppercase tracking-[0.1em] px-4 py-2 rounded-full transition-colors duration-200 cursor-pointer border-none ${
                    selectedCategory === cat
                      ? "bg-white text-indigo shadow-md"
                      : "bg-white/10 text-white/75 hover:bg-white/20 hover:text-white backdrop-blur-sm"
                  }`}
                >
                  {cat.split("&")[0].trim()}
                </button>
              ))}
            </div>
          ) : null}

          <div className="bg-white rounded-2xl md:rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-visible">
            <div className="flex flex-col md:flex-row md:items-stretch">
              <div className="relative z-10 flex-1 flex items-center px-5 py-3.5 sm:py-4 min-w-0">
                <HugeIcon
                  icon={Search01Icon}
                  size={18}
                  className="text-charcoal/35 shrink-0 mr-3"
                />
                <div className="flex flex-col justify-center min-w-0 flex-1">
                  <span className="text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em] mb-1">
                    Search dealers
                  </span>
                  <input
                    type="text"
                    placeholder="Firm, name, or locality…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="text-sm font-bold text-charcoal bg-transparent outline-none placeholder:text-[#b0bac8] placeholder:font-medium w-full py-0 border-none focus:ring-0 p-0"
                  />
                </div>
              </div>
              <div className="p-3 md:p-2 md:pl-0 shrink-0 flex">
                <Link
                  href="/dealer/register"
                  className="w-full md:w-auto md:min-w-[200px] bg-terracotta hover:bg-terracotta-hover text-white font-extrabold text-xs sm:text-sm uppercase tracking-[0.1em] px-6 py-4 md:py-0 md:rounded-full rounded-xl shadow-[0_8px_24px_rgba(201,91,60,0.35)] transition-all duration-250 cursor-pointer active:scale-[0.99] flex items-center justify-center gap-2 border-none"
                >
                  Register as dealer
                  <HugeIcon icon={ArrowRight01Icon} size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </PageHero>

      <div className="max-w-7xl mx-auto w-full px-6">
        {!directoryProfilesReady ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-[360px] rounded-3xl bg-sand/40 animate-pulse"
              />
            ))}
          </div>
        ) : filteredProfiles.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {filteredProfiles.map((profile) => (
              <DealerProfileCard key={profile.id} profile={profile} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-sand bg-white px-6 py-16 text-center shadow-[var(--shadow-card)]">
            <p className="text-charcoal/55 font-semibold">
              No dealers found matching your criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory(null);
              }}
              className="mt-4 text-sm font-bold text-terracotta hover:text-terracotta-hover cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        )}

        <section className="relative mt-16 overflow-hidden rounded-3xl bg-gradient-to-r from-indigo to-[#0f1c33] text-white p-8 md:p-12 shadow-[var(--shadow-card-hover)]">
          <div
            aria-hidden
            className="absolute top-0 right-0 w-[280px] h-[280px] bg-terracotta/20 rounded-full blur-[80px] pointer-events-none"
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl text-left">
              <h2 className="text-2xl sm:text-3xl font-serif font-black tracking-tight leading-tight">
                Are you a real estate professional?
              </h2>
              <p className="mt-3 text-white/70 text-sm leading-relaxed font-medium">
                List properties, manage buyer enquiries, and get verified in the SqftGo dealer directory.
              </p>
            </div>
            <Link
              href="/dealer/register"
              className="inline-flex items-center justify-center gap-2 shrink-0 px-6 py-3.5 rounded-xl bg-white text-indigo hover:bg-cream font-bold text-sm shadow-lg transition-colors"
            >
              Register as a dealer
              <HugeIcon icon={ArrowRight01Icon} size={16} />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
