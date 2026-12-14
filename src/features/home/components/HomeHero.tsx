"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { CustomSelect } from "@/components/ui";
import { ArrowRight, Search } from "@/lib/icons/lucide";
import {
  PROPERTY_TYPES,
  BUDGET_OPTIONS_BUY,
  BUDGET_OPTIONS_RENT,
} from "../data/constants";
import { useActiveCities } from "@/hooks/useActiveCities";

const HERO_TABS = [
  { key: "buy", label: "BUY" },
  { key: "rent", label: "RENT" },
  { key: "plots", label: "PLOTS" },
  { key: "commercial", label: "COMMERCIAL" },
] as const;

export function HomeHero() {
  const router = useRouter();
  const { setSelectedCity } = useApp();
  const { cities, cityOptionsWithoutAll, locationsReady } = useActiveCities();

  const [heroTab, setHeroTab] = useState<"buy" | "rent" | "plots" | "commercial">("buy");
  const [searchCity, setSearchCity] = useState("");
  const [searchLocality, setSearchLocality] = useState("");
  const [searchType, setSearchType] = useState("any");
  const [searchBudget, setSearchBudget] = useState("any");

  useEffect(() => {
    if (!locationsReady || cities.length === 0) return;
    if (!searchCity || !cities.some((c) => c.toLowerCase() === searchCity.toLowerCase())) {
      setSearchCity(cities[0] ?? "");
    }
  }, [locationsReady, cities, searchCity]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchCity) return;
    setSelectedCity(searchCity);
    const params = new URLSearchParams();
    params.set("city", searchCity);

    if (heroTab === "rent") {
      params.set("purpose", "rent");
    } else {
      // buy / plots / commercial all search the for-sale inventory
      params.set("purpose", "buy");
    }

    if (searchType !== "any") {
      params.set("type", searchType);
    } else if (heroTab === "plots") {
      params.set("type", "Industrial Plot");
    } else if (heroTab === "commercial") {
      params.set("type", "Commercial Space");
    }

    if (searchLocality) params.set("locality", searchLocality);
    if (searchBudget !== "any") params.set("budget", searchBudget);

    router.push(`/listings?${params.toString()}`);
  };

  return (
    <>
      <section className="relative w-full pt-2 pb-12 text-charcoal overflow-x-hidden z-10 px-4 md:px-6 bg-[#faf8f5]">
        <div className="max-w-7xl mx-auto w-full relative rounded-[36px] bg-[#0c1b33] min-h-[480px] md:min-h-[540px] flex items-end justify-center p-5 sm:p-8 pb-8 sm:pb-10 shadow-xl border border-white/5 overflow-visible">
          <div className="absolute inset-0 overflow-hidden rounded-[36px] select-none pointer-events-none">
            <img
              src="/indian_heritage_hero_bg.png"
              alt="Luxury Bharat Heritage Lake Palace Background"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#09152b]/55 via-[#09152b]/45 to-[#09152b]/80" />
          </div>

          <div className="w-full relative z-20 flex flex-col items-center gap-8 md:gap-10">
            {/* Headline — top of hero */}
            <div className="flex flex-col items-center gap-2 text-center pt-10 md:pt-14">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-black tracking-tight leading-tight text-white max-w-3xl">
                <span className="text-terracotta">believe</span> in finding it
              </h1>
              <p className="text-white/80 text-sm sm:text-base md:text-lg font-medium max-w-2xl leading-relaxed">
                {"with Bharat's largest choice of luxury & heritage homes"}
              </p>
            </div>

            {/* Search — horizontal bar layout (CTA on the right) */}
            <form
              onSubmit={handleHeroSearch}
              className="w-full max-w-5xl relative z-20"
            >
              {/* Tabs sit above the bar */}
              <div className="flex items-center gap-1 sm:gap-2 px-1 mb-3 overflow-x-auto scrollbar-none">
                {HERO_TABS.map((tab) => {
                  const active = heroTab === tab.key;
                  return (
                    <button
                      suppressHydrationWarning
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setHeroTab(tab.key);
                        setSearchType("any");
                        setSearchBudget("any");
                      }}
                      className={`shrink-0 text-xs sm:text-sm font-bold uppercase tracking-[0.1em] px-4 py-2 rounded-full transition-colors duration-200 cursor-pointer border-none ${
                        active
                          ? "bg-white text-indigo shadow-md"
                          : "bg-white/10 text-white/75 hover:bg-white/20 hover:text-white backdrop-blur-sm"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Single white strip: fields + CTA side-by-side on desktop */}
              <div className="bg-white rounded-2xl md:rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-visible">
                <div className="flex flex-col md:flex-row md:items-stretch">
                  {/* Fields */}
                  <div className="relative z-10 flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 min-w-0">
                    <div className="flex flex-col justify-center px-5 py-3.5 sm:py-4 border-b sm:border-b-0 sm:border-r border-[#eef1f5]">
                      <span className="text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em] mb-1">
                        Select City
                      </span>
                      <CustomSelect
                        options={cityOptionsWithoutAll}
                        value={searchCity}
                        onChange={setSearchCity}
                        placeholder={locationsReady ? "Select City" : "Loading cities…"}
                        searchable
                        buttonClassName="text-sm font-bold text-charcoal py-0 cursor-pointer w-full text-left"
                        inlineChevron
                        accent="indigo"
                      />
                    </div>

                    <div className="flex flex-col justify-center px-5 py-3.5 sm:py-4 border-b lg:border-b-0 lg:border-r border-[#eef1f5]">
                      <span className="text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em] mb-1">
                        Locality
                      </span>
                      <input
                        suppressHydrationWarning
                        type="text"
                        placeholder="Search locality..."
                        value={searchLocality}
                        onChange={(e) => setSearchLocality(e.target.value)}
                        className="text-sm font-bold text-charcoal bg-transparent outline-none placeholder:text-[#b0bac8] placeholder:font-medium w-full py-0 border-none focus:ring-0 p-0"
                      />
                    </div>

                    <div className="flex flex-col justify-center px-5 py-3.5 sm:py-4 border-b sm:border-b-0 sm:border-r border-[#eef1f5]">
                      <span className="text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em] mb-1">
                        Type
                      </span>
                      <CustomSelect
                        options={PROPERTY_TYPES}
                        value={searchType}
                        onChange={setSearchType}
                        placeholder="All Types"
                        buttonClassName="text-sm font-bold text-charcoal py-0 cursor-pointer w-full text-left"
                        inlineChevron
                        accent="indigo"
                      />
                    </div>

                    <div className="flex flex-col justify-center px-5 py-3.5 sm:py-4 border-b md:border-b-0 border-[#eef1f5]">
                      <span className="text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em] mb-1">
                        Budget Limit
                      </span>
                      <CustomSelect
                        options={heroTab === "rent" ? BUDGET_OPTIONS_RENT : BUDGET_OPTIONS_BUY}
                        value={searchBudget}
                        onChange={setSearchBudget}
                        placeholder="Any Price"
                        buttonClassName="text-sm font-bold text-charcoal py-0 cursor-pointer w-full text-left"
                        inlineChevron
                        accent="indigo"
                      />
                    </div>
                  </div>

                  {/* CTA — right rail on desktop, full width on mobile */}
                  <div className="p-3 md:p-2 md:pl-0 shrink-0 flex">
                    <button
                      suppressHydrationWarning
                      type="submit"
                      className="w-full md:w-auto md:min-w-[200px] bg-terracotta hover:bg-terracotta-hover text-white font-extrabold text-xs sm:text-sm uppercase tracking-[0.1em] px-6 py-4 md:py-0 md:rounded-full rounded-xl shadow-[0_8px_24px_rgba(201,91,60,0.35)] hover:shadow-[0_12px_28px_rgba(201,91,60,0.45)] transition-all duration-250 cursor-pointer active:scale-[0.99] flex items-center justify-center gap-2 group/btn border-none"
                    >
                      <Search className="w-4 h-4 md:hidden" />
                      <span className="hidden sm:inline">Find Properties</span>
                      <span className="sm:hidden">Search</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-1 hidden sm:block" />
                    </button>
                  </div>
                </div>
              </div>
            </form>

            {/* Trust stats */}
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 w-full max-w-4xl">
              {[
                { value: "1,200+", label: "Verified Listings" },
                { value: "100%", label: "RERA Certified" },
                { value: "₹4,200 Cr+", label: "Property Managed" },
                { value: "24/7", label: "Relocation Help" },
              ].map((stat, i) => (
                <div key={i} className="flex flex-col items-center gap-1 min-w-[100px]">
                  <span className="text-base sm:text-lg font-serif font-black text-white leading-none">
                    {stat.value}
                  </span>
                  <span className="text-[8px] font-bold text-white/50 uppercase tracking-widest leading-none">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
