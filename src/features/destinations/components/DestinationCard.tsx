"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight01Icon,
  Building03Icon,
  FavouriteIcon,
  Location01Icon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";
import { Destination } from "../data/destinations";
import { destinationSlug, weddingInventoryCount } from "../logic";
import { trackDestinationEvent } from "../analytics";
import { cityCoverImage } from "@/constants/city-images";

interface DestinationCardProps {
  dest: Destination;
  propertyCount?: number;
  className?: string;
  viewMode?: "grid" | "compact";
  featured?: boolean;
  index?: number;
}

export default function DestinationCard({
  dest,
  propertyCount = 0,
  className = "",
  viewMode = "grid",
  featured: _featured = false,
}: DestinationCardProps) {
  const targetUrl = `/destinations/${destinationSlug(dest.name)}`;
  const cover = cityCoverImage(dest.name, dest.image);
  const weddingCount = weddingInventoryCount(dest);
  const isCompact = viewMode === "compact";

  const onOpenGuide = () => {
    trackDestinationEvent("destinations_guide_open", {
      city: dest.name,
      region: dest.tag,
      view: viewMode,
      listings: propertyCount,
      wedding_inventory: weddingCount,
    });
  };

  if (isCompact) {
    return (
      <Link
        href={targetUrl}
        onClick={onOpenGuide}
        aria-label={`Open ${dest.name} city guide`}
        className={`group flex h-full w-full overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] ${className}`}
      >
        <div className="relative w-[140px] sm:w-[200px] shrink-0 overflow-hidden bg-sand/40">
          <Image
            src={cover}
            alt={dest.name}
            fill
            className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="200px"
          />
          <span className="absolute left-2.5 top-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-lg bg-white/95 px-2 py-1 text-[10px] font-bold text-indigo shadow-sm">
            {dest.tag}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 sm:p-5 text-left">
          <div className="min-w-0">
            <h3 className="font-serif text-xl font-black tracking-tight text-charcoal group-hover:text-indigo transition-colors truncate">
              {dest.name}
            </h3>
            <p className="mt-0.5 text-[12px] font-semibold text-charcoal/45 truncate">
              {dest.title}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-charcoal/55">
              <HugeIcon icon={Location01Icon} size={14} className="text-terracotta" />
              <span className="truncate">{dest.vibe}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-semibold text-charcoal/55">
            <span className="inline-flex items-center gap-1">
              <HugeIcon icon={Building03Icon} size={14} className="text-indigo" />
              {propertyCount} {propertyCount === 1 ? "listing" : "listings"}
            </span>
            {weddingCount > 0 ? (
              <span className="inline-flex items-center gap-1">
                <HugeIcon icon={FavouriteIcon} size={14} className="text-terracotta" />
                {weddingCount} wedding {weddingCount === 1 ? "spot" : "spots"}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <article
      className={`group flex h-full w-full flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] ${className}`}
    >
      <Link
        href={targetUrl}
        onClick={onOpenGuide}
        aria-label={`Open ${dest.name} city guide`}
        className="relative block aspect-[16/10] shrink-0 overflow-hidden bg-sand/50"
      >
        <Image
          src={cover}
          alt={dest.name}
          fill
          className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-charcoal/55 to-transparent"
        />
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-indigo shadow-sm">
          {dest.tag}
        </span>
      </Link>

      <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 text-left">
        <h3 className="font-serif text-[18px] font-black leading-snug tracking-tight text-charcoal line-clamp-1 group-hover:text-indigo transition-colors">
          {dest.name}
        </h3>
        <p className="mt-1 text-[12px] font-semibold text-charcoal/45 line-clamp-1">
          {dest.title}
        </p>
        <p className="mt-2 flex min-h-[1.25rem] items-center gap-1.5 text-[13px] font-medium text-charcoal/55">
          <HugeIcon icon={Location01Icon} size={14} className="text-terracotta" />
          <span className="truncate">{dest.vibe}</span>
        </p>
        <p className="mt-2 min-h-[2.5rem] line-clamp-2 text-[13px] leading-relaxed text-charcoal/60">
          {dest.desc}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-sand bg-cream/50 px-2 py-3">
          <div className="flex min-w-0 flex-col items-center gap-1 text-center px-0.5">
            <HugeIcon icon={Building03Icon} size={14} className="text-indigo" />
            <span className="text-[10px] font-medium text-charcoal/45">Listings</span>
            <span className="w-full text-[12px] font-bold tabular-nums text-charcoal truncate">
              {propertyCount}
            </span>
          </div>
          <div className="flex min-w-0 flex-col items-center gap-1 text-center border-l border-sand px-0.5">
            <HugeIcon icon={FavouriteIcon} size={14} className="text-indigo" />
            <span className="text-[10px] font-medium text-charcoal/45">Wedding</span>
            <span className="w-full text-[12px] font-bold tabular-nums text-charcoal truncate">
              {weddingCount}
            </span>
          </div>
        </div>

        <div className="mt-auto pt-4">
          <Link
            href={targetUrl}
            onClick={onOpenGuide}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo text-[13px] font-bold text-white transition-colors hover:bg-indigo-hover active:scale-[0.99]"
          >
            Open city guide
            <HugeIcon icon={ArrowRight01Icon} size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
