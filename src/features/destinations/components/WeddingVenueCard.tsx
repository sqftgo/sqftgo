"use client";

import Image from "next/image";
import {
  CheckmarkCircle02Icon,
  Location01Icon,
  UserMultiple02Icon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";
import type { WeddingVenue } from "../data/destinations";

interface WeddingVenueCardProps {
  venue: WeddingVenue;
  onInquire: (venue: WeddingVenue) => void;
}

function isIndicativeTariff(price: string): boolean {
  return /indicative/i.test(price) || /on request/i.test(price);
}

export default function WeddingVenueCard({ venue, onInquire }: WeddingVenueCardProps) {
  const tariffHint = isIndicativeTariff(venue.pricePerEvent)
    ? "Indicative 2026 band — not a live quote"
    : "Confirm current tariff with the venue";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-sand/40">
        <Image
          src={venue.image}
          alt={venue.name}
          fill
          className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-charcoal/60 to-transparent"
        />
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-indigo shadow-sm">
          {venue.type}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 text-left">
        <h3 className="font-serif text-[18px] font-black leading-snug tracking-tight text-charcoal line-clamp-2 group-hover:text-indigo transition-colors">
          {venue.name}
        </h3>
        <p className="mt-1 text-[12px] font-semibold text-charcoal/45 line-clamp-1">
          {venue.vibe}
        </p>

        {venue.areaNote ? (
          <p className="mt-2 flex items-start gap-1.5 text-[12px] font-medium text-terracotta">
            <HugeIcon icon={Location01Icon} size={14} className="mt-0.5 shrink-0" />
            <span>{venue.areaNote}</span>
          </p>
        ) : null}

        <p className="mt-2 min-h-[2.5rem] line-clamp-2 text-[13px] leading-relaxed text-charcoal/60">
          {venue.description}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-sand bg-cream/50 px-2 py-3">
          <div className="flex min-w-0 flex-col items-center gap-1 text-center px-1">
            <HugeIcon icon={UserMultiple02Icon} size={14} className="text-indigo" />
            <span className="text-[10px] font-medium text-charcoal/45">Capacity</span>
            <span className="w-full text-[11px] font-bold text-charcoal leading-snug line-clamp-2">
              {venue.capacity}
            </span>
          </div>
          <div className="flex min-w-0 flex-col items-center gap-1 text-center border-l border-sand px-1">
            <span className="text-[10px] font-medium text-charcoal/45">Tariff</span>
            <span className="w-full text-[11px] font-bold text-charcoal leading-snug line-clamp-2">
              {venue.pricePerEvent}
            </span>
            <span className="text-[9px] font-medium text-charcoal/40 leading-snug">
              {tariffHint}
            </span>
          </div>
        </div>

        {venue.highlights.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-1.5">
            {venue.highlights.slice(0, 3).map((h) => (
              <li
                key={h}
                className="flex items-start gap-2 text-[12px] font-medium leading-snug text-charcoal/70"
              >
                <HugeIcon
                  icon={CheckmarkCircle02Icon}
                  size={14}
                  className="mt-0.5 shrink-0 text-emerald-600"
                />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto pt-4">
          <button
            type="button"
            onClick={() => onInquire(venue)}
            className="flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-indigo text-[13px] font-bold text-white transition-colors hover:bg-indigo-hover active:scale-[0.99]"
          >
            Enquire about this venue
          </button>
        </div>
      </div>
    </article>
  );
}
