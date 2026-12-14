"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight01Icon,
  Building03Icon,
  CalendarHeartIcon,
  CompassIcon,
  FavouriteIcon,
  Location01Icon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";
import { PageHero, PageHeroStat } from "@/components/layout/PageHero";
import { useApp } from "@/context/AppContext";
import { PropertyCard } from "@/features/properties";
import { Destination, WeddingVenue, WeddingProperty } from "../data/destinations";
import {
  destinationListingsHref,
  destinationServiceHref,
  destinationSlug,
  destinationsForProvidedCities,
  listingsInDestination,
  weddingInventoryCount,
} from "../logic";
import { trackDestinationEvent } from "../analytics";
import WeddingInquiryModal from "./WeddingInquiryModal";
import WeddingVenueCard from "./WeddingVenueCard";
import WeddingEstateCard from "./WeddingEstateCard";
import { cityCoverImage } from "@/constants/city-images";

interface CityPageLayoutProps {
  destination: Destination;
  providedDestinations?: Destination[];
}

export default function CityPageLayout({ destination, providedDestinations }: CityPageLayoutProps) {
  const { properties, locations } = useApp();
  const [inquiryTarget, setInquiryTarget] = useState<{
    item: WeddingVenue | WeddingProperty;
    type: "venue" | "property";
  } | null>(null);

  const venues = destination.weddingVenues || [];
  const uniqueProperties = destination.uniqueWeddingProperties || [];
  const weddingCount = weddingInventoryCount(destination);
  const liveListings = useMemo(
    () => listingsInDestination(properties, destination.name),
    [properties, destination.name]
  );
  const listingPreview = liveListings.slice(0, 6);
  const listingsHref = destinationListingsHref(destination.name);

  const catalog = useMemo(
    () => providedDestinations ?? destinationsForProvidedCities(locations),
    [providedDestinations, locations]
  );

  const sameRegion = catalog.filter(
    (d) =>
      d.name.toLowerCase() !== destination.name.toLowerCase() &&
      d.tag === destination.tag
  );
  const fallback = catalog.filter(
    (d) =>
      d.name.toLowerCase() !== destination.name.toLowerCase() &&
      d.tag !== destination.tag
  );
  const relatedDestinations = [...sameRegion, ...fallback].slice(0, 3);

  const guidePath = `/destinations/${destinationSlug(destination.name)}`;

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    trackDestinationEvent("city_guide_section_scroll", {
      city: destination.name,
      section: id,
    });
  };

  const serviceCategories = [
    {
      name: "Wedding Planners",
      desc: `Find planners who already know venues and vendors in ${destination.name}.`,
      icon: CalendarHeartIcon,
    },
    {
      name: "Event Managers",
      desc: `Get help with guests, logistics, and on-ground coordination in ${destination.name}.`,
      icon: CompassIcon,
    },
  ] as const;

  const navItems = [
    { id: "about", label: "About" },
    { id: "venues", label: "Wedding venues", hide: venues.length === 0 },
    { id: "estates", label: "Estate ideas", hide: uniqueProperties.length === 0 },
    { id: "listings", label: "Homes for sale" },
    { id: "zones", label: "Popular areas" },
    { id: "plan", label: "Get help" },
  ].filter((s) => !s.hide);

  return (
    <div className="min-h-screen bg-cream flex flex-col text-charcoal relative">
      {/* Hero — homepage stage layout */}
      <PageHero
        backgroundSrc={cityCoverImage(destination.name, destination.image)}
        backgroundAlt={`${destination.name} — ${destination.title}`}
        footer={
          <>
            <PageHeroStat
              value={liveListings.length}
              label={liveListings.length === 1 ? "Live Listing" : "Live Listings"}
            />
            <PageHeroStat
              value={weddingCount}
              label={weddingCount === 1 ? "Wedding Spot" : "Wedding Spots"}
            />
            <PageHeroStat value={destination.tag} label="Region" />
            <PageHeroStat value={destination.vibe} label="City Vibe" />
          </>
        }
      >
        <div className="flex flex-col items-center gap-3 text-center pt-10 md:pt-14 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            <HugeIcon icon={Location01Icon} size={14} className="text-gold" />
            {destination.tag}
          </span>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-black tracking-tight leading-[0.95] text-white">
            <span className="text-terracotta">believe</span> in {destination.name}
          </h1>

          <p className="text-white/85 text-sm sm:text-base md:text-lg font-medium leading-relaxed">
            <span className="text-gold font-bold">{destination.title}</span>
            <span className="mx-2 text-white/35">·</span>
            {destination.desc}
          </p>
        </div>

        <div className="w-full max-w-3xl">
          <div className="bg-white rounded-2xl md:rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-stretch divide-y sm:divide-y-0 sm:divide-x divide-[#eef1f5]">
              <Link
                href={listingsHref}
                className="flex-1 flex items-center gap-3 px-5 py-4 hover:bg-cream/50 transition-colors text-left"
              >
                <HugeIcon icon={Building03Icon} size={18} className="text-indigo shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em]">
                    Buy or rent
                  </span>
                  <span className="text-sm font-bold text-charcoal truncate">
                    {liveListings.length > 0
                      ? `${liveListings.length} homes in ${destination.name}`
                      : `Browse homes in ${destination.name}`}
                  </span>
                </div>
              </Link>

              {venues.length > 0 ? (
                <button
                  type="button"
                  onClick={() => scrollTo("venues")}
                  className="flex-1 flex items-center gap-3 px-5 py-4 hover:bg-cream/50 transition-colors text-left cursor-pointer border-none bg-transparent"
                >
                  <HugeIcon icon={FavouriteIcon} size={18} className="text-terracotta shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em]">
                      Celebrate
                    </span>
                    <span className="text-sm font-bold text-charcoal truncate">
                      {venues.length} wedding {venues.length === 1 ? "venue" : "venues"}
                    </span>
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => scrollTo("zones")}
                  className="flex-1 flex items-center gap-3 px-5 py-4 hover:bg-cream/50 transition-colors text-left cursor-pointer border-none bg-transparent"
                >
                  <HugeIcon icon={Location01Icon} size={18} className="text-terracotta shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold text-[#9aa5b5] uppercase tracking-[0.12em]">
                      Explore
                    </span>
                    <span className="text-sm font-bold text-charcoal truncate">Popular areas</span>
                  </div>
                </button>
              )}

              <div className="p-3 sm:p-2 shrink-0 flex">
                <button
                  type="button"
                  onClick={() => scrollTo("about")}
                  className="w-full sm:w-auto sm:min-w-[160px] bg-terracotta hover:bg-terracotta-hover text-white font-extrabold text-xs uppercase tracking-[0.1em] px-5 py-3.5 sm:py-0 rounded-full shadow-[0_8px_24px_rgba(201,91,60,0.35)] transition-all cursor-pointer active:scale-[0.99] flex items-center justify-center gap-2 border-none"
                >
                  Start guide
                  <HugeIcon icon={ArrowRight01Icon} size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </PageHero>

      {/* Quick facts — understandable snapshot for normal users */}
      <section className="max-w-7xl mx-auto w-full px-4 md:px-8 -mt-4 mb-2 relative z-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              label: "Typical prices",
              value: destination.averagePrice || "On request",
            },
            {
              label: "Best known for",
              value: destination.vibe,
            },
            {
              label: "Local contact",
              value: destination.agentName || "SqftGo partners",
            },
          ].map((fact) => (
            <div
              key={fact.label}
              className="rounded-2xl bg-white px-4 py-3.5 shadow-[var(--shadow-card)] text-left"
            >
              <p className="text-[10px] font-bold uppercase tracking-widest text-charcoal/40">
                {fact.label}
              </p>
              <p className="mt-1 text-sm font-bold text-charcoal leading-snug">{fact.value}</p>
            </div>
          ))}
        </div>
      </section>

      <main className="max-w-7xl mx-auto w-full px-4 md:px-8 py-8 flex flex-col gap-16 text-left">
        {/* Section nav */}
        <nav
          aria-label="City guide sections"
          className="sticky top-16 z-30 -mx-1 px-1 py-2 bg-cream/95 backdrop-blur-md border-b border-sand/80"
        >
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {navItems.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => scrollTo(s.id)}
                className="shrink-0 px-3.5 py-2 rounded-xl text-[11px] font-bold text-charcoal/65 bg-white border border-sand hover:border-indigo/30 hover:text-indigo transition-colors cursor-pointer"
              >
                {s.label}
              </button>
            ))}
          </div>
        </nav>

        {/* About */}
        <section id="about" className="flex flex-col gap-4 scroll-mt-28">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
              About {destination.name}
            </h2>
            <p className="mt-2 text-sm text-charcoal/55 font-medium max-w-[60ch]">
              A short introduction so you know what this city is known for.
            </p>
          </div>
          <p className="text-sm md:text-base leading-relaxed text-charcoal/75 font-medium max-w-[65ch]">
            {destination.history || destination.desc}
          </p>
        </section>

        {/* Wedding venues */}
        <section id="venues" className="flex flex-col gap-8 scroll-mt-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
                Wedding venues
              </h2>
              <p className="mt-2 text-sm text-charcoal/55 font-medium max-w-md">
                Popular hotels and palaces for destination weddings. Prices shown are indicative, not live quotes.
              </p>
            </div>
          </div>

          {venues.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {venues.map((venue) => (
                <WeddingVenueCard
                  key={venue.id}
                  venue={venue}
                  onInquire={(item) => setInquiryTarget({ item, type: "venue" })}
                />
              ))}
            </div>
          ) : (
            <div className="py-12 border border-dashed border-sand rounded-3xl px-8 bg-white/60">
              <p className="text-sm text-charcoal/55 font-medium">
                No curated wedding venues for {destination.name} yet. Browse homes below or hire a local planner.
              </p>
            </div>
          )}
        </section>

        {/* Estate ideas */}
        <section id="estates" className="flex flex-col gap-8 scroll-mt-28 pt-2 border-t border-sand/60">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
                Estate ideas
              </h2>
              <p className="mt-2 text-sm text-charcoal/55 font-medium max-w-md">
                Example heritage estate styles in this market — for inspiration, not live sale listings.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {uniqueProperties.length > 0 ? (
              uniqueProperties.map((prop) => (
                <WeddingEstateCard
                  key={prop.id}
                  property={prop}
                  onInquire={(item) => setInquiryTarget({ item, type: "property" })}
                />
              ))
            ) : (
              <div className="col-span-full py-12 text-center bg-white rounded-3xl p-8 shadow-[var(--shadow-card)]">
                <p className="text-sm text-charcoal/55 font-medium">
                  No estate ideas listed for {destination.name} yet.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Live homes */}
        <section id="listings" className="flex flex-col gap-8 scroll-mt-28 pt-2 border-t border-sand/60">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
                Homes for sale &amp; rent
              </h2>
              <p className="mt-2 text-sm text-charcoal/55 font-medium max-w-md">
                Live SqftGo listings you can inquire on right now in {destination.name}.
              </p>
            </div>
            <Link
              href={listingsHref}
              className="inline-flex items-center gap-1 text-sm font-bold text-terracotta hover:text-terracotta-hover shrink-0"
            >
              View all
              <HugeIcon icon={ArrowRight01Icon} size={14} />
            </Link>
          </div>

          {listingPreview.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
              {listingPreview.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <div className="py-12 text-center bg-white rounded-3xl p-8 shadow-[var(--shadow-card)]">
              <p className="text-sm text-charcoal/55 font-medium">
                No active listings in {destination.name} yet.
              </p>
              <Link
                href="/listings"
                className="inline-flex items-center gap-1 mt-4 text-sm font-bold text-terracotta hover:text-terracotta-hover"
              >
                Browse all cities
                <HugeIcon icon={ArrowRight01Icon} size={14} />
              </Link>
            </div>
          )}
        </section>

        {/* Popular areas */}
        <section id="zones" className="flex flex-col gap-8 scroll-mt-28 pt-2 border-t border-sand/60">
          <div className="border-b border-sand pb-5">
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
              Popular areas
            </h2>
            <p className="mt-2 text-sm text-charcoal/55 font-medium max-w-md">
              Neighbourhoods people ask about most — plus a map to get oriented.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl p-6 flex flex-col gap-4 shadow-[var(--shadow-card)]">
              <h3 className="text-base font-serif font-black text-charcoal">Prime localities</h3>
              <div className="flex flex-wrap gap-2">
                {destination.topLocalities.length > 0 ? (
                  destination.topLocalities.map((loc) => (
                    <span
                      key={loc}
                      className="inline-flex items-center gap-1.5 bg-cream border border-sand text-charcoal font-semibold text-xs px-3 py-2 rounded-xl"
                    >
                      <HugeIcon icon={Location01Icon} size={14} className="text-terracotta" />
                      {loc}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-charcoal/50 font-medium">
                    Area notes for {destination.name} will appear as the guide expands.
                  </p>
                )}
              </div>
              <div className="mt-auto p-4 rounded-2xl bg-cream/80 text-sm text-charcoal/70 font-medium leading-relaxed">
                {destination.desc}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-3xl overflow-hidden shadow-[var(--shadow-card)] min-h-[320px]">
              <iframe
                title={`${destination.name} map`}
                width="100%"
                height="100%"
                style={{ border: 0, minHeight: "320px" }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(
                  `${destination.name}, ${destination.tag}, India`
                )}&t=&z=12&ie=UTF8&iwloc=&output=embed`}
              />
            </div>
          </div>
        </section>

        {/* Get help */}
        <section id="plan" className="flex flex-col gap-6 scroll-mt-28 pt-2 border-t border-sand/60">
          <div className="border-b border-sand pb-5">
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
              Get help planning
            </h2>
            <p className="mt-2 text-sm text-charcoal/55 font-medium max-w-md">
              Connect with local professionals who already work in {destination.name}.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {serviceCategories.map(({ name, desc, icon }) => {
              const href = destinationServiceHref({
                category: name,
                city: destination.name,
                fromPath: guidePath,
              });
              return (
                <Link
                  key={name}
                  href={href}
                  onClick={() =>
                    trackDestinationEvent("city_guide_service_handoff", {
                      city: destination.name,
                      category: name,
                    })
                  }
                  className="group flex items-start gap-4 rounded-3xl bg-white p-6 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow"
                >
                  <div className="w-12 h-12 rounded-2xl bg-indigo/5 flex items-center justify-center text-indigo group-hover:bg-indigo group-hover:text-white transition-colors shrink-0">
                    <HugeIcon icon={icon} size={20} />
                  </div>
                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    <h3 className="font-serif font-black text-xl text-charcoal group-hover:text-indigo transition-colors">
                      {name}
                    </h3>
                    <p className="text-sm text-charcoal/60 font-medium leading-relaxed">{desc}</p>
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-terracotta mt-auto pt-1">
                      Browse in {destination.name}
                      <HugeIcon icon={ArrowRight01Icon} size={14} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Related cities */}
        <section className="flex flex-col gap-6 pt-8 border-t border-sand">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-2xl font-serif font-black text-charcoal">
                More cities to explore
              </h3>
              {sameRegion.length > 0 ? (
                <p className="text-sm text-charcoal/50 font-medium mt-1 inline-flex items-center gap-1.5">
                  <HugeIcon icon={CompassIcon} size={14} className="text-terracotta" />
                  Also in {destination.tag}
                </p>
              ) : null}
            </div>
            <Link
              href="/destinations"
              className="inline-flex items-center gap-1 text-sm font-bold text-terracotta hover:text-terracotta-hover shrink-0"
            >
              All destinations
              <HugeIcon icon={ArrowRight01Icon} size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedDestinations.map((d) => (
              <Link
                key={d.name}
                href={`/destinations/${destinationSlug(d.name)}`}
                className="group bg-white rounded-3xl overflow-hidden shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-sand/40">
                  <Image
                    src={cityCoverImage(d.name, d.image)}
                    alt={d.name}
                    fill
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    sizes="(max-width: 640px) 100vw, 33vw"
                  />
                  <span className="absolute left-3 top-3 rounded-lg bg-white/95 px-2 py-1 text-[10px] font-bold text-indigo">
                    {d.tag}
                  </span>
                </div>
                <div className="p-4 text-left">
                  <h4 className="font-serif font-black text-lg text-charcoal group-hover:text-indigo transition-colors">
                    {d.name}
                  </h4>
                  <p className="mt-0.5 text-xs font-semibold text-charcoal/50">{d.vibe}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {inquiryTarget ? (
        <WeddingInquiryModal
          item={inquiryTarget.item}
          itemType={inquiryTarget.type}
          destinationName={destination.name}
          onClose={() => setInquiryTarget(null)}
        />
      ) : null}
    </div>
  );
}
