"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { ALL_BHARAT_CITY, isAllBharatCity } from "@/constants/cities";
import { isServiceDirectoryCategory } from "@/features/dealers";
import { servicePlatformService } from "@/services";
import type { DirectoryProfile, ServiceType } from "@/types";
import { ServiceProfileCard } from "@/features/services/components/ServiceProfileCard";
import {
  ServiceFilterPanel,
  type ServiceFilterState,
} from "@/features/services/components/ServiceFilterPanel";
import { PageHero, PageHeroStat } from "@/components/layout/PageHero";
import { CustomSelect, EmptyState } from "@/components/ui";
import { useActiveCities } from "@/hooks/useActiveCities";
import { HugeIcon } from "@/lib/icons/hugeicon";
import {
  FilterHorizontalIcon,
  Login01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { ArrowRight, Search } from "@/lib/icons/lucide";

const TRUST_OPTIONS = [
  { label: "Any professional", value: "any" },
  { label: "Verified only", value: "verified" },
];

function filterServiceProfiles(
  list: DirectoryProfile[],
  filters: ServiceFilterState
): DirectoryProfile[] {
  const q = filters.query.trim().toLowerCase();
  return list.filter((p) => {
    if (
      filters.city &&
      !isAllBharatCity(filters.city) &&
      p.city.toLowerCase() !== filters.city.toLowerCase()
    ) {
      return false;
    }
    if (filters.category !== "all" && p.category !== filters.category) {
      return false;
    }
    if (filters.verifiedOnly && p.verificationStatus !== "verified") {
      return false;
    }
    if (q) {
      const haystack = [
        p.firmName,
        p.ownerName,
        p.category,
        p.city,
        p.address,
        p.description,
        p.intro,
        ...(p.specialties ?? []),
        ...(p.servicesOffered ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function ServicesContent() {
  const {
    directoryProfiles,
    directoryProfilesReady,
    selectedCity,
    setSelectedCity,
  } = useApp();
  const { cities, cityOptions, cityOptionsWithoutAll, locationsReady } =
    useActiveCities();
  const searchParams = useSearchParams();
  const categoryFromUrl = searchParams.get("category");
  const cityFromUrl = searchParams.get("city");
  const queryFromUrl = searchParams.get("q") || searchParams.get("query") || "";

  const [filters, setFilters] = useState<ServiceFilterState>({
    city: "",
    query: queryFromUrl,
    category:
      categoryFromUrl && categoryFromUrl !== "all" ? categoryFromUrl : "all",
    verifiedOnly: false,
  });
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState("relevance");

  useEffect(() => {
    void servicePlatformService
      .listServiceTypes(false)
      .then(setServiceTypes)
      .catch(() => setServiceTypes([]));
  }, []);

  // Match HomeHero: default to a concrete city once locations load
  useEffect(() => {
    if (!locationsReady || cities.length === 0) return;
    setFilters((prev) => {
      const fromUrl = cityFromUrl?.trim();
      const preferred =
        fromUrl && !isAllBharatCity(fromUrl)
          ? fromUrl
          : selectedCity && !isAllBharatCity(selectedCity)
            ? selectedCity
            : prev.city;
      const nextCity =
        preferred &&
        cities.some((c) => c.toLowerCase() === preferred.toLowerCase())
          ? cities.find((c) => c.toLowerCase() === preferred.toLowerCase()) ??
            cities[0]
          : cities[0];
      if (prev.city === nextCity) return prev;
      return { ...prev, city: nextCity ?? "" };
    });
  }, [locationsReady, cities, cityFromUrl, selectedCity]);

  useEffect(() => {
    if (categoryFromUrl && categoryFromUrl !== "all") {
      setFilters((prev) =>
        prev.category === categoryFromUrl
          ? prev
          : { ...prev, category: categoryFromUrl }
      );
    }
    if (queryFromUrl) {
      setFilters((prev) =>
        prev.query === queryFromUrl ? prev : { ...prev, query: queryFromUrl }
      );
    }
  }, [categoryFromUrl, queryFromUrl]);

  const serviceProfiles = useMemo(
    () =>
      directoryProfiles.filter(
        (p) => isServiceDirectoryCategory(p.category) && p.listingActive !== false
      ),
    [directoryProfiles]
  );

  const cityScopedProfiles = useMemo(() => {
    if (!filters.city || isAllBharatCity(filters.city)) return serviceProfiles;
    return serviceProfiles.filter(
      (p) => p.city.toLowerCase() === filters.city.toLowerCase()
    );
  }, [serviceProfiles, filters.city]);

  const categoryMeta = useMemo(() => {
    if (serviceTypes.length > 0) {
      return serviceTypes.map((st) => ({
        name: st.name,
        title: st.name,
        icon: st.icon,
      }));
    }
    return Array.from(new Set(serviceProfiles.map((p) => p.category)))
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ name, title: name, icon: undefined as string | undefined }));
  }, [serviceTypes, serviceProfiles]);

  const categorySelectOptions = useMemo(
    () => [
      { label: "All Types", value: "all" },
      ...categoryMeta.map((c) => ({ label: c.title, value: c.name })),
    ],
    [categoryMeta]
  );

  const filteredProfiles = useMemo(
    () => filterServiceProfiles(serviceProfiles, filters),
    [serviceProfiles, filters]
  );

  const sortedProfiles = useMemo(() => {
    const list = [...filteredProfiles];
    switch (sortOrder) {
      case "name":
        return list.sort((a, b) => a.firmName.localeCompare(b.firmName));
      case "verified":
        return list.sort((a, b) => {
          const av = a.verificationStatus === "verified" ? 0 : 1;
          const bv = b.verificationStatus === "verified" ? 0 : 1;
          if (av !== bv) return av - bv;
          return a.firmName.localeCompare(b.firmName);
        });
      case "rating":
        return list.sort((a, b) => {
          const ar = a.averageRating ?? 0;
          const br = b.averageRating ?? 0;
          if (br !== ar) return br - ar;
          return (b.reviewCount ?? 0) - (a.reviewCount ?? 0);
        });
      default:
        return list.sort((a, b) => {
          const ap = a.websitePromotionActive ? 0 : 1;
          const bp = b.websitePromotionActive ? 0 : 1;
          if (ap !== bp) return ap - bp;
          const av = a.verificationStatus === "verified" ? 0 : 1;
          const bv = b.verificationStatus === "verified" ? 0 : 1;
          if (av !== bv) return av - bv;
          return a.firmName.localeCompare(b.firmName);
        });
    }
  }, [filteredProfiles, sortOrder]);

  const verifiedCount = useMemo(
    () =>
      cityScopedProfiles.filter((p) => p.verificationStatus === "verified")
        .length,
    [cityScopedProfiles]
  );

  const handleFilterChange = (next: ServiceFilterState) => {
    setFilters(next);
    if (
      next.city &&
      !isAllBharatCity(next.city) &&
      next.city.toLowerCase() !== selectedCity.trim().toLowerCase()
    ) {
      setSelectedCity(next.city);
    }
  };

  const resetFilters = () => {
    const fallbackCity =
      (selectedCity && !isAllBharatCity(selectedCity) && selectedCity) ||
      cities[0] ||
      "";
    setFilters({
      city: fallbackCity,
      query: "",
      category: "all",
      verifiedOnly: false,
    });
    setSortOrder("relevance");
  };

  const scrollToDirectory = () => {
    document
      .getElementById("service-directory")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="min-h-[100dvh] bg-cream pb-24">
      <PageHero
        backgroundSrc="/services_hero.png"
        backgroundAlt="Local real estate services in your city"
        footer={
          <>
            <PageHeroStat
              value={cityScopedProfiles.length || "—"}
              label="Local Pros"
            />
            <PageHeroStat
              value={categoryMeta.length || "—"}
              label="Service Types"
            />
            <PageHeroStat value={verifiedCount || "—"} label="Verified" />
            <PageHeroStat value="Bookable" label="Visit Slots" />
          </>
        }
      >
        <div className="flex flex-col items-center gap-2 text-center pt-10 md:pt-14">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-black tracking-tight leading-tight text-white max-w-3xl">
            <span className="text-terracotta">believe</span> in local experts
          </h1>
          <p className="text-white/80 text-sm sm:text-base md:text-lg font-medium max-w-2xl leading-relaxed">
            with trusted architects, contractors &amp; home partners near you
          </p>
        </div>

        <form
          className="w-full max-w-5xl relative z-20"
          onSubmit={(e) => {
            e.preventDefault();
            if (filters.city) setSelectedCity(filters.city);
            scrollToDirectory();
          }}
        >
          {/* Single white strip: fields + CTA — same shell as HomeHero */}
          <div className="bg-white rounded-2xl md:rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-visible">
            <div className="flex flex-col md:flex-row md:items-stretch">
              <div className="relative z-10 flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 min-w-0">
                <div className="flex flex-col justify-center px-5 py-3.5 sm:py-4 border-b sm:border-b-0 sm:border-r border-[#eef1f5]">
                  <span className="text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em] mb-1">
                    Select City
                  </span>
                  <CustomSelect
                    options={cityOptionsWithoutAll}
                    value={filters.city}
                    onChange={(val) =>
                      handleFilterChange({ ...filters, city: val })
                    }
                    placeholder={
                      locationsReady ? "Select City" : "Loading cities…"
                    }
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
                    type="text"
                    placeholder="Search locality..."
                    value={filters.query}
                    onChange={(e) =>
                      handleFilterChange({ ...filters, query: e.target.value })
                    }
                    className="text-sm font-bold text-charcoal bg-transparent outline-none placeholder:text-[#b0bac8] placeholder:font-medium w-full py-0 border-none focus:ring-0 p-0"
                  />
                </div>

                <div className="flex flex-col justify-center px-5 py-3.5 sm:py-4 border-b sm:border-b-0 sm:border-r border-[#eef1f5]">
                  <span className="text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em] mb-1">
                    Type
                  </span>
                  <CustomSelect
                    options={categorySelectOptions}
                    value={filters.category}
                    onChange={(val) =>
                      handleFilterChange({ ...filters, category: val })
                    }
                    placeholder="All Types"
                    buttonClassName="text-sm font-bold text-charcoal py-0 cursor-pointer w-full text-left"
                    inlineChevron
                    accent="indigo"
                  />
                </div>

                <div className="flex flex-col justify-center px-5 py-3.5 sm:py-4 border-b md:border-b-0 border-[#eef1f5]">
                  <span className="text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em] mb-1">
                    Trust
                  </span>
                  <CustomSelect
                    options={TRUST_OPTIONS}
                    value={filters.verifiedOnly ? "verified" : "any"}
                    onChange={(val) =>
                      handleFilterChange({
                        ...filters,
                        verifiedOnly: val === "verified",
                      })
                    }
                    placeholder="Any professional"
                    buttonClassName="text-sm font-bold text-charcoal py-0 cursor-pointer w-full text-left"
                    inlineChevron
                    accent="indigo"
                  />
                </div>
              </div>

              <div className="p-3 md:p-2 md:pl-0 shrink-0 flex">
                <button
                  type="submit"
                  className="w-full md:w-auto md:min-w-[200px] bg-terracotta hover:bg-terracotta-hover text-white font-extrabold text-xs sm:text-sm uppercase tracking-[0.1em] px-6 py-4 md:py-0 md:rounded-full rounded-xl shadow-[0_8px_24px_rgba(201,91,60,0.35)] hover:shadow-[0_12px_28px_rgba(201,91,60,0.45)] transition-all duration-250 cursor-pointer active:scale-[0.99] flex items-center justify-center gap-2 group/btn border-none"
                >
                  <Search className="w-4 h-4 md:hidden" />
                  <span className="hidden sm:inline">Find Services</span>
                  <span className="sm:hidden">Search</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-1 hidden sm:block" />
                </button>
              </div>
            </div>
          </div>
        </form>
      </PageHero>

      <section
        id="service-directory"
        className="w-full max-w-7xl mx-auto px-6 scroll-mt-24"
      >
        {/* Horizontal filter bar — same pattern as Filter Properties */}
        <div className="w-full bg-white border border-sand rounded-3xl p-4 md:p-5 shadow-md grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-nowrap gap-4 items-end mb-4 z-20 relative text-left">
          <div className="flex flex-col gap-1.5 min-w-[130px] flex-grow md:flex-grow-0">
            <span className="text-[9px] font-bold text-charcoal/40 uppercase tracking-widest leading-none">
              City
            </span>
            <CustomSelect
              options={cityOptions}
              value={filters.city}
              onChange={(val) => handleFilterChange({ ...filters, city: val })}
              searchable
              buttonClassName="bg-cream/40 border border-sand text-charcoal text-xs font-bold rounded-xl px-3 py-2.5 hover:border-terracotta transition-colors text-left w-full cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-1.5 min-w-[180px] flex-grow">
            <span className="text-[9px] font-bold text-charcoal/40 uppercase tracking-widest leading-none">
              Search
            </span>
            <div className="relative">
              <input
                type="text"
                value={filters.query}
                onChange={(e) =>
                  handleFilterChange({ ...filters, query: e.target.value })
                }
                placeholder="e.g. architect, interiors, Malviya Nagar"
                className="bg-cream/40 border border-sand text-charcoal text-xs font-bold rounded-xl pl-8 pr-3 py-2.5 hover:border-terracotta focus:outline-none focus:border-terracotta transition-colors w-full"
              />
              <HugeIcon
                icon={Search01Icon}
                size={14}
                className="text-charcoal/40 absolute left-3 top-1/2 -translate-y-1/2"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5 min-w-[160px] flex-grow md:flex-grow-0">
            <span className="text-[9px] font-bold text-charcoal/40 uppercase tracking-widest leading-none">
              Service type
            </span>
            <CustomSelect
              options={categorySelectOptions}
              value={filters.category}
              onChange={(val) =>
                handleFilterChange({ ...filters, category: val })
              }
              buttonClassName="bg-cream/40 border border-sand text-charcoal text-xs font-bold rounded-xl px-3 py-2.5 hover:border-terracotta transition-colors text-left w-full cursor-pointer"
            />
          </div>

          <div className="flex lg:hidden gap-2 items-stretch pt-2 lg:pt-0 self-end w-full sm:col-span-2 lg:col-span-1">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-sand bg-white text-charcoal text-xs font-bold flex-grow cursor-pointer"
            >
              <HugeIcon
                icon={FilterHorizontalIcon}
                size={16}
                className="text-terracotta"
              />
              <span>More filters</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-4">
          <div className="hidden lg:block lg:col-span-3">
            <ServiceFilterPanel
              filters={filters}
              onFilterChange={handleFilterChange}
              onReset={resetFilters}
              categories={categoryMeta}
              scopedProfiles={cityScopedProfiles}
            />
          </div>

          <div className="col-span-1 lg:col-span-9">
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-sand text-left">
                <div>
                  <span className="text-[10px] font-black text-charcoal/40 uppercase tracking-wider">
                    Showing {sortedProfiles.length} services
                    {filters.city && !isAllBharatCity(filters.city)
                      ? ` in ${filters.city}`
                      : ""}
                  </span>
                  <h2 className="font-serif font-black text-2xl text-charcoal mt-1">
                    {filters.category === "all"
                      ? "All professionals"
                      : filters.category}
                  </h2>
                </div>
                <CustomSelect
                  options={[
                    { label: "Best match", value: "relevance" },
                    { label: "Name A–Z", value: "name" },
                    { label: "Verified first", value: "verified" },
                    { label: "Top rated", value: "rating" },
                  ]}
                  value={sortOrder}
                  onChange={setSortOrder}
                  className="w-44"
                  buttonClassName="bg-white border border-sand text-charcoal text-xs font-bold rounded-xl px-3 py-2.5 hover:border-terracotta transition-colors text-left w-full cursor-pointer"
                  align="right"
                />
              </div>

              {!directoryProfilesReady && sortedProfiles.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-[360px] rounded-3xl bg-sand/40 animate-pulse"
                    />
                  ))}
                </div>
              ) : sortedProfiles.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                  {sortedProfiles.map((profile) => (
                    <ServiceProfileCard key={profile.id} profile={profile} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No services found"
                  description={`Nothing matched your filters${
                    filters.city && !isAllBharatCity(filters.city)
                      ? ` in ${filters.city}`
                      : ""
                  }. Try another type, clear search, or reset.`}
                  actionLabel="Reset filters"
                  onAction={resetFilters}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile more-filters drawer */}
      {mobileFiltersOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            className="absolute inset-0 bg-charcoal/40 border-none cursor-pointer"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-cream p-4 pb-8 shadow-2xl">
            <ServiceFilterPanel
              filters={filters}
              onFilterChange={handleFilterChange}
              onReset={() => {
                resetFilters();
                setMobileFiltersOpen(false);
              }}
              categories={categoryMeta}
              scopedProfiles={cityScopedProfiles}
              onClose={() => setMobileFiltersOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <section className="relative z-20 pb-20 px-6 max-w-7xl mx-auto w-full">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-indigo to-[#0f1c33] text-white p-8 md:p-12 shadow-[var(--shadow-card-hover)]">
          <div
            aria-hidden
            className="absolute top-0 right-0 w-[280px] h-[280px] bg-terracotta/20 rounded-full blur-[80px] pointer-events-none"
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl text-left">
              <h2 className="text-2xl sm:text-3xl font-serif font-black tracking-tight leading-tight">
                Offer your service on SqftGo?
              </h2>
              <p className="mt-3 text-white/70 text-sm leading-relaxed font-medium">
                Reach relocators in your city. Manage profile, verification, and
                visit bookings in one place.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link
                href="/services/login"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/10 border border-white/20 text-white hover:bg-white/15 font-bold text-sm transition-colors"
              >
                <HugeIcon icon={Login01Icon} size={16} />
                Login
              </Link>
              <Link
                href="/services/register"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white text-indigo hover:bg-cream font-bold text-sm shadow-lg transition-colors"
              >
                Register
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function ServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen flex items-center justify-center bg-cream py-32">
          <div className="text-indigo font-bold text-sm">Loading services…</div>
        </div>
      }
    >
      <ServicesContent />
    </Suspense>
  );
}
