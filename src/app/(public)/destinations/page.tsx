"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight01Icon,
  CalendarHeartIcon,
  Cancel01Icon,
  CompassIcon,
  Copy01Icon,
  GridViewIcon,
  ListViewIcon,
  FavouriteIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";
import { CustomSelect } from "@/components/ui";
import { useApp } from "@/context/AppContext";

import {
  type DestinationSortBy,
  countActiveListingsByCity,
  countListingsInDestinations,
  destinationServiceHref,
  destinationsForProvidedCities,
  filterDestinations,
  regionForSelectedCity,
  sortDestinations,
  tagStatsForDestinations,
  tagsForDestinations,
  totalWeddingHotspots,
  trackDestinationEvent,
} from "@/features/destinations";
import DestinationHero from "@/features/destinations/components/DestinationHero";
import DestinationsFilter from "@/features/destinations/components/DestinationsFilter";
import DestinationCard from "@/features/destinations/components/DestinationCard";

const DESTINATION_SERVICE_CATEGORIES = [
  {
    name: "Event Managers",
    desc: "Coordinate destination celebrations, logistics, and guest experiences.",
    icon: CompassIcon,
  },
  {
    name: "Wedding Planners",
    desc: "Plan destination weddings end-to-end — venues, decor, and vendors.",
    icon: CalendarHeartIcon,
  },
] as const;

const SORT_OPTIONS: { value: DestinationSortBy; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "properties", label: "Most properties" },
  { value: "score", label: "Highest growth score" },
  { value: "wedding", label: "Wedding hotspots" },
  { value: "name", label: "A–Z" },
];

function parseSort(raw: string | null): DestinationSortBy {
  const allowed = SORT_OPTIONS.map((o) => o.value);
  return allowed.includes(raw as DestinationSortBy)
    ? (raw as DestinationSortBy)
    : "recommended";
}

function DestinationsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { properties, selectedCity, locations } = useApp();
  const [copied, setCopied] = useState(false);

  const [activeFilter, setActiveFilter] = useState(
    () => searchParams.get("region") || "All"
  );
  const [limitToSelectedCityRegion, setLimitToSelectedCityRegion] = useState(
    () => searchParams.get("near") === "1"
  );
  const [onlyWeddingDestinations, setOnlyWeddingDestinations] = useState(
    () => searchParams.get("wedding") === "1"
  );
  const [viewMode, setViewMode] = useState<"grid" | "compact">(
    () => (searchParams.get("view") === "compact" ? "compact" : "grid")
  );
  const [sortBy, setSortBy] = useState<DestinationSortBy>(() =>
    parseSort(searchParams.get("sort"))
  );

  const catalog = useMemo(
    () => destinationsForProvidedCities(locations),
    [locations]
  );
  const tags = useMemo(() => tagsForDestinations(catalog), [catalog]);

  const selectedCityRegion = useMemo(
    () => regionForSelectedCity(selectedCity, locations),
    [selectedCity, locations]
  );

  const cityPropertiesMap = useMemo(
    () => countActiveListingsByCity(properties),
    [properties]
  );

  const tagStats = useMemo(
    () => tagStatsForDestinations(cityPropertiesMap, catalog),
    [cityPropertiesMap, catalog]
  );

  const weddingHotspots = useMemo(() => totalWeddingHotspots(catalog), [catalog]);
  const destinationListingCount = useMemo(
    () => countListingsInDestinations(properties, catalog),
    [properties, catalog]
  );

  const filteredDestinations = useMemo(
    () =>
      filterDestinations({
        destinations: catalog,
        activeFilter,
        selectedCityRegion,
        limitToSelectedCityRegion,
        onlyWeddingDestinations,
      }),
    [
      catalog,
      activeFilter,
      selectedCityRegion,
      limitToSelectedCityRegion,
      onlyWeddingDestinations,
    ]
  );

  const sortedDestinations = useMemo(
    () => sortDestinations(filteredDestinations, sortBy, cityPropertiesMap),
    [filteredDestinations, sortBy, cityPropertiesMap]
  );

  const syncQuery = useCallback(
    (next: {
      region?: string;
      wedding?: boolean;
      near?: boolean;
      sort?: DestinationSortBy;
      view?: "grid" | "compact";
    }) => {
      const params = new URLSearchParams(searchParams.toString());
      const region = next.region ?? activeFilter;
      const wedding = next.wedding ?? onlyWeddingDestinations;
      const near = next.near ?? limitToSelectedCityRegion;
      const sort = next.sort ?? sortBy;
      const view = next.view ?? viewMode;

      if (region && region !== "All") params.set("region", region);
      else params.delete("region");

      if (wedding) params.set("wedding", "1");
      else params.delete("wedding");

      if (near) params.set("near", "1");
      else params.delete("near");

      if (sort !== "recommended") params.set("sort", sort);
      else params.delete("sort");

      if (view === "compact") params.set("view", "compact");
      else params.delete("view");

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [
      searchParams,
      activeFilter,
      onlyWeddingDestinations,
      limitToSelectedCityRegion,
      sortBy,
      viewMode,
      router,
      pathname,
    ]
  );

  useEffect(() => {
    if (activeFilter !== "All" && tags.length > 1 && !tags.includes(activeFilter)) {
      setActiveFilter("All");
    }
  }, [tags, activeFilter]);

  const handleRegionChange = (val: string) => {
    setActiveFilter(val);
    trackDestinationEvent("destinations_region_select", { region: val });
    if (val !== "All") {
      setLimitToSelectedCityRegion(false);
      syncQuery({ region: val, near: false });
    } else {
      syncQuery({ region: val });
    }
  };

  const clearAllFilters = () => {
    setActiveFilter("All");
    setLimitToSelectedCityRegion(false);
    setOnlyWeddingDestinations(false);
    setSortBy("recommended");
    setViewMode("grid");
    syncQuery({
      region: "All",
      near: false,
      wedding: false,
      sort: "recommended",
      view: "grid",
    });
    trackDestinationEvent("destinations_clear_filters");
  };

  const copyDiscoveryUrl = async () => {
    try {
      const url =
        typeof window !== "undefined"
          ? window.location.href
          : `${pathname}${searchParams.toString() ? `?${searchParams}` : ""}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      trackDestinationEvent("destinations_copy_url", {
        region: activeFilter,
        wedding: onlyWeddingDestinations,
        near: limitToSelectedCityRegion,
        sort: sortBy,
        view: viewMode,
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (activeFilter !== "All") {
      chips.push({
        key: "region",
        label: `Region · ${activeFilter}`,
        onClear: () => handleRegionChange("All"),
      });
    }
    if (limitToSelectedCityRegion && selectedCityRegion !== "All") {
      chips.push({
        key: "near",
        label: `Near · ${selectedCityRegion}`,
        onClear: () => {
          setLimitToSelectedCityRegion(false);
          syncQuery({ near: false });
          trackDestinationEvent("destinations_refine_near", { enabled: false });
        },
      });
    }
    if (onlyWeddingDestinations) {
      chips.push({
        key: "wedding",
        label: "Wedding hotspots",
        onClear: () => {
          setOnlyWeddingDestinations(false);
          syncQuery({ wedding: false });
          trackDestinationEvent("destinations_refine_wedding", { enabled: false });
        },
      });
    }
    if (sortBy !== "recommended") {
      const sortLabel =
        SORT_OPTIONS.find((o) => o.value === sortBy)?.label || sortBy;
      chips.push({
        key: "sort",
        label: `Sort · ${sortLabel}`,
        onClear: () => {
          setSortBy("recommended");
          syncQuery({ sort: "recommended" });
          trackDestinationEvent("destinations_sort", { sort: "recommended" });
        },
      });
    }
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handlers close over latest sync state
  }, [
    activeFilter,
    limitToSelectedCityRegion,
    selectedCityRegion,
    onlyWeddingDestinations,
    sortBy,
  ]);

  const hasActiveFilters = activeChips.length > 0;

  return (
    <div className="flex flex-col w-full min-h-[100dvh] relative bg-cream">
      <DestinationHero
        totalDestinations={catalog.length}
        totalProperties={destinationListingCount}
        totalWeddingHotspots={weddingHotspots}
      />

      <section
        id="destination-catalog"
        className="relative scroll-mt-24 py-10 px-4 md:px-8 max-w-7xl mx-auto w-full z-20"
      >
        <DestinationsFilter
          tags={tags}
          activeFilter={activeFilter}
          setActiveFilter={handleRegionChange}
          tagStats={tagStats}
        />

        <div className="mb-8 flex flex-col gap-4">
          {selectedCityRegion !== "All" ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl bg-white px-4 py-3 shadow-[var(--shadow-card)]">
              <div className="flex items-start gap-2 text-sm text-charcoal/75">
                <HugeIcon icon={CompassIcon} size={16} className="text-terracotta mt-0.5" />
                <p className="font-medium leading-relaxed">
                  Near{" "}
                  <span className="font-bold text-charcoal">{selectedCity}</span>
                  {" "}limits results to{" "}
                  <span className="font-bold text-charcoal">{selectedCityRegion}</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !limitToSelectedCityRegion;
                  setLimitToSelectedCityRegion(next);
                  if (next) setActiveFilter("All");
                  syncQuery({ near: next, region: next ? "All" : activeFilter });
                  trackDestinationEvent("destinations_refine_near", {
                    enabled: next,
                    region: selectedCityRegion,
                  });
                }}
                className="shrink-0 px-4 py-2 rounded-xl bg-indigo text-white text-xs font-bold hover:bg-indigo-hover active:scale-[0.98] transition-colors cursor-pointer"
                suppressHydrationWarning
              >
                {limitToSelectedCityRegion
                  ? "Show all regions"
                  : `Near ${selectedCityRegion} only`}
              </button>
            </div>
          ) : null}

          {hasActiveFilters ? (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClear}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-sand text-[11px] font-bold text-charcoal hover:border-indigo/30 transition-colors cursor-pointer"
                >
                  {chip.label}
                  <HugeIcon icon={Cancel01Icon} size={12} className="opacity-60" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[11px] font-bold text-terracotta hover:text-terracotta-hover cursor-pointer"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => void copyDiscoveryUrl()}
                className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-sand text-[11px] font-bold text-indigo hover:border-indigo/30 cursor-pointer"
              >
                {copied ? (
                  <>
                    <HugeIcon icon={Tick02Icon} size={14} className="text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <HugeIcon icon={Copy01Icon} size={14} />
                    Copy link
                  </>
                )}
              </button>
            </div>
          ) : null}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-y border-sand py-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="tabular-nums text-xs font-bold bg-indigo text-white px-3 py-1.5 rounded-lg">
                {sortedDestinations.length}
              </span>
              <span className="text-sm font-medium text-charcoal/60">
                {sortedDestinations.length === 1 ? "city" : "cities"} in view
              </span>
            </div>

            <div className="flex items-center gap-2 w-full lg:w-auto justify-between lg:justify-end flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const next = !onlyWeddingDestinations;
                  setOnlyWeddingDestinations(next);
                  syncQuery({ wedding: next });
                  trackDestinationEvent("destinations_refine_wedding", {
                    enabled: next,
                  });
                }}
                suppressHydrationWarning
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer active:scale-[0.98] ${
                  onlyWeddingDestinations
                    ? "bg-terracotta text-white"
                    : "bg-white border border-sand text-charcoal/70 hover:border-indigo/30"
                }`}
                title="Show only destinations with curated wedding inventory"
              >
                <HugeIcon icon={FavouriteIcon} size={14} />
                Wedding hotspots
              </button>

              <CustomSelect
                options={SORT_OPTIONS}
                value={sortBy}
                onChange={(val) => {
                  const next = val as DestinationSortBy;
                  setSortBy(next);
                  syncQuery({ sort: next });
                  trackDestinationEvent("destinations_sort", { sort: next });
                }}
                className="w-48"
                buttonClassName="bg-white border border-sand text-charcoal text-xs font-bold rounded-xl px-3 py-2.5 hover:border-terracotta transition-colors text-left w-full cursor-pointer"
                align="right"
                accent="indigo"
              />

              <div className="flex items-center bg-white border border-sand p-1 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("grid");
                    syncQuery({ view: "grid" });
                    trackDestinationEvent("destinations_view_mode", { view: "grid" });
                  }}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer active:scale-[0.98] ${
                    viewMode === "grid"
                      ? "bg-indigo text-white"
                      : "text-charcoal/45 hover:text-indigo"
                  }`}
                  title="Grid view"
                  aria-label="Grid view"
                >
                  <HugeIcon icon={GridViewIcon} size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("compact");
                    syncQuery({ view: "compact" });
                    trackDestinationEvent("destinations_view_mode", {
                      view: "compact",
                    });
                  }}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer active:scale-[0.98] ${
                    viewMode === "compact"
                      ? "bg-indigo text-white"
                      : "text-charcoal/45 hover:text-indigo"
                  }`}
                  title="Compact list view"
                  aria-label="Compact list view"
                >
                  <HugeIcon icon={ListViewIcon} size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {sortedDestinations.length > 0 ? (
          viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
              {sortedDestinations.map((dest) => (
                <DestinationCard
                  key={dest.name}
                  dest={dest}
                  propertyCount={cityPropertiesMap[dest.name.toLowerCase()] || 0}
                  viewMode="grid"
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {sortedDestinations.map((dest) => (
                <DestinationCard
                  key={dest.name}
                  dest={dest}
                  propertyCount={cityPropertiesMap[dest.name.toLowerCase()] || 0}
                  viewMode="compact"
                />
              ))}
            </div>
          )
        ) : (
          <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-[var(--shadow-card)]">
            <HugeIcon icon={CompassIcon} size={36} className="text-charcoal/25 mx-auto mb-4" />
            <h3 className="font-serif font-black text-xl text-charcoal mb-2">
              No matching destinations
            </h3>
            <p className="text-sm font-medium text-charcoal/55 max-w-md mx-auto">
              {onlyWeddingDestinations
                ? "No wedding hotspot destinations match your current filters."
                : "Try another region, or clear the near-city limit."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {onlyWeddingDestinations ? (
                <button
                  type="button"
                  onClick={() => {
                    setOnlyWeddingDestinations(false);
                    syncQuery({ wedding: false });
                  }}
                  className="px-4 py-2 rounded-xl bg-terracotta text-white text-xs font-bold hover:bg-terracotta-hover cursor-pointer"
                >
                  Clear wedding filter
                </button>
              ) : null}
              {activeFilter !== "All" ? (
                <button
                  type="button"
                  onClick={() => handleRegionChange("All")}
                  className="px-4 py-2 rounded-xl bg-indigo text-white text-xs font-bold hover:bg-indigo-hover cursor-pointer"
                >
                  Show all regions
                </button>
              ) : null}
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2 rounded-xl border border-sand bg-white text-charcoal text-xs font-bold cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="relative px-4 md:px-8 pb-20 max-w-7xl mx-auto w-full">
        <div className="rounded-3xl bg-gradient-to-r from-indigo to-[#0f1c33] text-white p-8 md:p-10 shadow-[var(--shadow-card-hover)]">
          <h2 className="font-serif font-black text-2xl md:text-3xl tracking-tight">
            Destination service partners
          </h2>
          <p className="mt-2 text-sm text-white/70 font-medium max-w-xl">
            After you pick a city, bring in planners who already work those venues and estates.
          </p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {DESTINATION_SERVICE_CATEGORIES.map(({ name, desc, icon }) => {
              const href = destinationServiceHref({
                category: name,
                city: selectedCityRegion !== "All" ? selectedCity : undefined,
                fromPath: "/destinations",
              });
              return (
                <Link
                  key={name}
                  href={href}
                  onClick={() =>
                    trackDestinationEvent("destinations_service_handoff", {
                      category: name,
                      source: "index",
                    })
                  }
                  className="group flex items-start gap-4 rounded-2xl bg-white/10 border border-white/10 p-5 hover:bg-white/15 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <HugeIcon icon={icon} size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif font-black text-lg text-white">{name}</h3>
                    <p className="mt-1 text-sm text-white/65 font-medium leading-relaxed">
                      {desc}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-white/90">
                      Browse directory
                      <HugeIcon icon={ArrowRight01Icon} size={14} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function DestinationsPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-[100dvh] flex items-center justify-center bg-cream py-32">
          <div className="text-indigo font-bold text-sm">Loading destinations…</div>
        </div>
      }
    >
      <DestinationsContent />
    </Suspense>
  );
}
