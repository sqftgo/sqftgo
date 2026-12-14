"use client";

import Link from "next/link";
import { Building2, MapPin, BadgeCheck } from "@/lib/icons/lucide";
import type { DirectoryProfile } from "@/types";
import { serviceProfilePath } from "@/lib/services/public-profile-path";

type ServiceProfileCardProps = {
  profile: DirectoryProfile;
  className?: string;
};

function formatStat(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "0";
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(Math.round(n));
}

export function ServiceProfileCard({ profile, className = "" }: ServiceProfileCardProps) {
  const cover = profile.coverImageUrl;
  const avatar = profile.logoUrl;
  const bio = profile.intro || profile.description || profile.category;
  const reviews = profile.reviewCount ?? 0;
  const rating =
    profile.averageRating != null && profile.averageRating > 0
      ? profile.averageRating
      : null;
  const servicesCount = profile.servicesOffered?.length ?? 0;
  const isVerified = profile.verificationStatus === "verified";
  const href = serviceProfilePath(profile);

  return (
    <Link
      href={href}
      className={`group relative flex h-full w-full flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] ${className}`}
    >
      <div className="relative h-[128px] w-full shrink-0 overflow-hidden bg-gradient-to-br from-indigo via-[#243a5c] to-[#0f1c33]">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            className="h-full w-full object-cover object-center opacity-80 transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : null}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/50 to-transparent"
        />
        <span className="absolute left-3 top-3 z-10 max-w-[55%] truncate rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-charcoal shadow-sm">
          {profile.category}
        </span>
        <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-indigo shadow-sm">
          View profile
        </span>
      </div>

      <div className="relative z-10 -mt-9 flex items-end px-4 sm:px-5">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-[3px] border-white bg-cream shadow-md">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt={profile.firmName}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-indigo/5 text-indigo">
              <Building2 className="h-6 w-6" />
            </div>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-4 sm:px-5 pt-3 text-left">
        <div className="flex items-center gap-1.5 min-w-0">
          <h3 className="truncate font-serif text-[18px] font-black leading-tight tracking-tight text-charcoal group-hover:text-indigo transition-colors">
            {profile.firmName}
          </h3>
          {isVerified ? (
            <BadgeCheck className="h-4 w-4 shrink-0 text-terracotta" />
          ) : null}
        </div>
        <p className="mt-0.5 truncate text-[12px] font-semibold text-charcoal/45">
          {profile.ownerName}
        </p>
        <p className="mt-2 flex min-h-[1.25rem] items-center gap-1.5 text-[13px] font-medium text-charcoal/55">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta" />
          <span className="truncate">{profile.city || profile.address}</span>
        </p>
        <p className="mt-2 min-h-[2.5rem] line-clamp-2 text-[13px] leading-relaxed text-charcoal/60">
          {bio}
        </p>

        <div className="mt-auto mb-4 grid grid-cols-3 gap-2 rounded-2xl border border-sand bg-cream/50 px-2 py-3 text-center">
          <div className="min-w-0 px-1">
            <p className="text-[15px] font-bold tabular-nums text-indigo">
              {formatStat(servicesCount)}
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-charcoal/45">Services</p>
          </div>
          <div className="min-w-0 border-x border-sand px-1">
            <p className="text-[15px] font-bold tabular-nums text-indigo">
              {formatStat(reviews)}
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-charcoal/45">Reviews</p>
          </div>
          <div className="min-w-0 px-1">
            <p className="text-[15px] font-bold tabular-nums text-indigo">
              {rating != null ? rating.toFixed(1) : "—"}
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-charcoal/45">Rating</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
