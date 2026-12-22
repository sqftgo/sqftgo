"use client";

import Link from "next/link";
import { Building2, MapPin, type LucideIcon } from "@/lib/icons/lucide";

export type SoftProfileStat = {
  icon: LucideIcon;
  label: string;
  value: string;
  /** When true, value can wrap so longer labels like "Under Construction" stay fully visible. */
  allowWrap?: boolean;
};

export type SoftProfileCardData = {
  href: string;
  name: string;
  role: string;
  /** Fully visible chip on the image (e.g. lifecycle). */
  badge?: string;
  location?: string;
  image?: string | null;
  stats: SoftProfileStat[];
  ctaLabel?: string;
};

type SoftProfileCardProps = {
  data: SoftProfileCardData;
  className?: string;
};

/** Branded project/listing profile card — shared media + detail shell. */
export function SoftProfileCard({ data, className = "" }: SoftProfileCardProps) {
  const imageBadge = data.badge || data.role.split("·")[0]?.trim() || "Project";

  return (
    <article
      className={`group flex h-full w-full flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] ${className}`}
    >
      <Link href={data.href} className="relative block aspect-[16/10] shrink-0 overflow-hidden bg-sand/50">
        {data.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.image}
            alt={data.name}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-indigo/25">
            <Building2 className="h-10 w-10" />
          </div>
        )}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-charcoal/55 to-transparent"
        />
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-bold leading-snug text-indigo shadow-sm whitespace-normal">
          {imageBadge}
        </span>
      </Link>

      <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 text-left">
        <h3 className="font-serif text-[17px] font-black leading-snug tracking-tight text-charcoal line-clamp-2 min-h-[2.5rem] group-hover:text-indigo transition-colors">
          {data.name}
        </h3>
        <p className="mt-1.5 text-[12px] font-semibold text-charcoal/45 line-clamp-1">{data.role}</p>
        <p className="mt-2 flex min-h-[1.25rem] items-center gap-1.5 text-[13px] font-medium text-charcoal/55">
          {data.location ? (
            <>
              <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta" />
              <span className="truncate">{data.location}</span>
            </>
          ) : null}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-sand bg-cream/50 px-2 py-3">
          {data.stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="flex min-w-0 flex-col items-center gap-1 text-center px-0.5">
                <Icon className="h-3.5 w-3.5 shrink-0 text-indigo" strokeWidth={1.75} />
                <span className="text-[10px] font-medium text-charcoal/45">{stat.label}</span>
                <span
                  className={`w-full min-h-[2rem] text-[11px] font-bold text-charcoal leading-snug ${
                    stat.allowWrap
                      ? "whitespace-normal break-words"
                      : "truncate"
                  }`}
                >
                  {stat.value}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-auto pt-4">
          <Link
            href={data.href}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-indigo text-[13px] font-bold text-white transition-colors hover:bg-indigo-hover active:scale-[0.99]"
          >
            {data.ctaLabel || "View details"}
          </Link>
        </div>
      </div>
    </article>
  );
}
