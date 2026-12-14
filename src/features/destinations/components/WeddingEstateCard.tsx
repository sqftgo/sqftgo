"use client";

import Image from "next/image";
import {
  CheckmarkBadge02Icon,
  Location01Icon,
} from "@hugeicons/core-free-icons";
import { HugeIcon } from "@/lib/icons/hugeicon";
import type { WeddingProperty } from "../data/destinations";

interface WeddingEstateCardProps {
  property: WeddingProperty;
  onInquire: (property: WeddingProperty) => void;
}

function parseSpecLine(text: string, index: number): { id: string; value: string; label: string } {
  const match = text.match(/^([\d,.]+(?:\s*-\s*[\d,.]+)?)\s+(.+)$/);
  return {
    id: `spec-${index}`,
    value: match?.[1] ?? text,
    label: match?.[2] ?? "",
  };
}

function specParts(specs: string | undefined): { id: string; value: string; label: string }[] {
  if (!specs || typeof specs !== "string") return [];
  return specs
    .split("•")
    .map((part) => part.trim())
    .filter(Boolean)
    .map(parseSpecLine);
}

export default function WeddingEstateCard({ property, onInquire }: WeddingEstateCardProps) {
  const specs = specParts(property.specs).slice(0, 3);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]">
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-sand/40">
        <Image
          src={property.image}
          alt={property.title}
          fill
          className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-charcoal/55 to-transparent"
        />
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-indigo shadow-sm">
          Inspiration · {property.propertyType}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 text-left">
        <p className="text-[10px] font-bold uppercase tracking-widest text-terracotta">
          Example only — not a live listing
        </p>
        <h3 className="mt-1 font-serif text-[18px] font-black leading-snug tracking-tight text-charcoal line-clamp-2 group-hover:text-indigo transition-colors">
          {property.title}
        </h3>
        <p className="mt-2 flex min-h-[1.25rem] items-center gap-1.5 text-[13px] font-medium text-charcoal/55">
          <HugeIcon icon={Location01Icon} size={14} className="text-terracotta shrink-0" />
          <span className="truncate">{property.location}</span>
        </p>
        <p className="mt-2 min-h-[2.5rem] line-clamp-2 text-[13px] leading-relaxed text-charcoal/60">
          {property.description}
        </p>

        {specs.length > 0 ? (
          <div
            className={`mt-4 grid gap-2 rounded-2xl border border-sand bg-cream/50 px-2 py-3 ${
              specs.length >= 3 ? "grid-cols-3" : "grid-cols-2"
            }`}
          >
            {specs.map((spec) => (
              <div
                key={spec.id}
                className="flex min-w-0 flex-col items-center gap-1 text-center px-0.5"
              >
                <span className="w-full text-[12px] font-bold tabular-nums text-charcoal truncate">
                  {spec.value}
                </span>
                {spec.label ? (
                  <span className="text-[10px] font-medium text-charcoal/45 line-clamp-2 leading-snug">
                    {spec.label}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-sand bg-cream/50 px-3 py-3 text-center">
            <p className="text-[12px] font-bold text-charcoal">{property.price}</p>
            <p className="mt-0.5 text-[10px] font-medium text-charcoal/45">Example price band</p>
          </div>
        )}

        {property.features.length > 0 ? (
          <ul className="mt-3 grid grid-cols-1 min-[420px]:grid-cols-2 gap-1.5">
            {property.features.slice(0, 4).map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-1.5 text-[12px] font-medium leading-snug text-charcoal/70"
              >
                <HugeIcon
                  icon={CheckmarkBadge02Icon}
                  size={14}
                  className="mt-0.5 shrink-0 text-indigo"
                />
                <span className="line-clamp-2">{feature}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto pt-4">
          <button
            type="button"
            onClick={() => onInquire(property)}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-terracotta text-[13px] font-bold text-white transition-colors hover:bg-terracotta-hover active:scale-[0.99]"
          >
            Ask about similar estates
          </button>
        </div>
      </div>
    </article>
  );
}
