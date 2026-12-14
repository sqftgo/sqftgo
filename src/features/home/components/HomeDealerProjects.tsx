"use client";

import React, { useMemo, useRef } from "react";
import { Briefcase, ChevronLeft, ChevronRight, IndianRupee, Star } from "@/lib/icons/lucide";
import { useProjectsQuery } from "@/hooks";
import { formatIndianCurrency } from "@/lib/format";
import type { Project } from "@/types";
import { scrollContainer } from "../lib/scrollContainer";
import { PARTNER_CARD_RAIL } from "../lib/cardRail";
import { CarouselEdgeFade } from "./CarouselEdgeFade";
import { SoftProfileCard } from "./SoftProfileCard";

function formatProjectPrice(p: Project): string {
  if (p.priceFrom == null && p.priceTo == null) return "On request";
  if (p.priceFrom != null && p.priceTo != null) {
    if (p.priceFrom === p.priceTo) return formatIndianCurrency(p.priceFrom, "buy");
    return formatIndianCurrency(p.priceFrom, "buy");
  }
  if (p.priceFrom != null) return formatIndianCurrency(p.priceFrom, "buy");
  return formatIndianCurrency(p.priceTo!, "buy");
}

export function HomeDealerProjects() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const query = useProjectsQuery({ limit: 12, offset: 0 });

  const projects = useMemo(() => {
    const items = (query.data?.items ?? []).filter((p) => p.status === "Active");
    const featured = items.filter((p) => p.featured);
    const pool = featured.length > 0 ? featured : items;
    return pool.slice(0, 8);
  }, [query.data?.items]);

  if (query.isPending && !query.data) {
    return (
      <section className="relative py-16 bg-cream w-full px-6 border-b border-sand/40">
        <div className="max-w-7xl mx-auto">
          <div className="h-8 w-56 bg-sand/40 rounded-xl animate-pulse mb-6" />
          <div className="flex gap-5 overflow-hidden">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`${PARTNER_CARD_RAIL} h-[380px] bg-sand/30 rounded-3xl animate-pulse`}
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (projects.length === 0) return null;

  const useGrid = projects.length <= 2;

  return (
    <section className="relative py-20 bg-cream w-full px-6 border-b border-sand/40">
      <div className="max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div className="flex flex-col gap-2 text-left">
            <h2 className="text-2xl sm:text-3xl font-serif font-black text-charcoal tracking-tight">
              Projects from our partners
            </h2>
            <p className="text-charcoal/55 text-sm font-medium max-w-xl">
              Townships and inventory portfolios marketed by verified dealers.
            </p>
          </div>

          {!useGrid ? (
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
          ) : null}
        </div>

        {useGrid ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {projects.map((project) => (
              <SoftProfileCard key={project.id} data={toCardData(project)} />
            ))}
          </div>
        ) : (
          <CarouselEdgeFade fadeColor="var(--brand-cream)">
            <div
              ref={scrollRef}
              className="flex overflow-x-auto gap-5 pb-4 no-scrollbar snap-x snap-mandatory scroll-smooth items-stretch"
            >
              {projects.map((project) => (
                <div
                  key={project.id}
                  className={PARTNER_CARD_RAIL}
                >
                  <SoftProfileCard data={toCardData(project)} />
                </div>
              ))}
            </div>
          </CarouselEdgeFade>
        )}
      </div>
    </section>
  );
}

function toCardData(project: Project) {
  const configs =
    project.configurations.length > 0
      ? project.configurations.slice(0, 2).join(", ")
      : project.propertyTypes.slice(0, 2).join(", ") || "—";

  return {
    href: `/projects/${project.id}`,
    name: project.title,
    role: project.ownershipRole,
    badge: project.lifecycle,
    location: [project.locality, project.city].filter(Boolean).join(", "),
    image: project.images?.[0] ?? null,
    stats: [
      {
        icon: Star,
        label: "Status",
        value: project.lifecycle,
        allowWrap: true,
      },
      { icon: Briefcase, label: "Units", value: configs },
      { icon: IndianRupee, label: "Price", value: formatProjectPrice(project) },
    ],
    ctaLabel: "View Project",
  };
}
