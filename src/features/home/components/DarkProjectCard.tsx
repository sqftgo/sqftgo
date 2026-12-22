"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Building2,
  Copy,
  Heart,
  IndianRupee,
  MessageCircle,
  Phone,
  Eye,
  Star,
} from "@/lib/icons/lucide";
import { useState } from "react";

export type DarkProjectCardData = {
  id: string;
  href: string;
  title: string;
  subtitle: string;
  image?: string | null;
  verified?: boolean;
  ratingLabel?: string;
  phoneHref?: string | null;
  messageHref?: string | null;
  priceLabel?: string;
  favorite?: boolean;
  onToggleFavorite?: () => void;
};

type DarkProjectCardProps = {
  data: DarkProjectCardData;
  className?: string;
};

export function DarkProjectCard({ data, className = "" }: DarkProjectCardProps) {
  const [copied, setCopied] = useState(false);

  const copyLink = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${data.href}`
        : data.href;
    void navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <article
      className={`flex w-full flex-col gap-3 rounded-[28px] border border-white/[0.08] bg-[#1a1d24] p-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.55)] ${className}`}
    >
      {/* Header nest */}
      <div className="relative flex gap-3 rounded-[22px] bg-[#252830] p-3">
        <Link
          href={data.href}
          className="relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[18px] bg-[#32363f]"
        >
          {data.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.image}
              alt={data.title}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-white/25">
              <Building2 className="h-8 w-8" />
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1 pr-10 text-left">
          <div className="flex items-center gap-1.5">
            <Link
              href={data.href}
              className="truncate text-[15px] font-bold tracking-tight text-white hover:text-white/90"
            >
              {data.title}
            </Link>
            {data.verified ? (
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#3b82f6]">
                <BadgeCheck className="h-3 w-3 text-white" />
              </span>
            ) : null}
          </div>
          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-white/45">
            {data.subtitle}
          </p>
          {data.ratingLabel ? (
            <p className="mt-2 flex items-center gap-1 text-[12px] font-semibold text-white/80">
              <Star className="h-3.5 w-3.5 fill-[#f5c542] text-[#f5c542]" />
              <span className="truncate">{data.ratingLabel}</span>
            </p>
          ) : null}
        </div>

        {data.onToggleFavorite ? (
          <button
            type="button"
            aria-label={data.favorite ? "Remove from favorites" : "Save"}
            aria-pressed={Boolean(data.favorite)}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              data.onToggleFavorite?.();
            }}
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
              data.favorite
                ? "border-rose-400/40 bg-rose-500/20 text-rose-300"
                : "border-white/15 bg-transparent text-white/55 hover:text-white"
            }`}
          >
            <Heart className={`h-4 w-4 ${data.favorite ? "fill-current" : ""}`} />
          </button>
        ) : (
          <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/35">
            <Heart className="h-4 w-4" />
          </span>
        )}
      </div>

      {/* Action bar */}
      <div className="grid grid-cols-5 gap-2">
        <Link
          href={data.href}
          aria-label="View project"
          className="flex h-12 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#f5d76e] via-[#5eead4] to-[#60a5fa] text-white shadow-[0_0_24px_rgba(94,234,212,0.35)] transition-transform active:scale-[0.98]"
        >
          <Eye className="h-5 w-5" />
        </Link>

        {data.phoneHref ? (
          <a
            href={data.phoneHref}
            aria-label="Call"
            className="flex h-12 items-center justify-center rounded-[16px] bg-white/[0.06] text-white/55 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Phone className="h-5 w-5" />
          </a>
        ) : (
          <span className="flex h-12 items-center justify-center rounded-[16px] bg-white/[0.04] text-white/25">
            <Phone className="h-5 w-5" />
          </span>
        )}

        {data.messageHref?.startsWith("http") || data.messageHref?.startsWith("https") ? (
          <a
            href={data.messageHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Message"
            className="flex h-12 items-center justify-center rounded-[16px] bg-white/[0.06] text-white/55 transition-colors hover:bg-white/10 hover:text-white"
          >
            <MessageCircle className="h-5 w-5" />
          </a>
        ) : (
          <Link
            href={data.messageHref || data.href}
            aria-label="Enquire"
            className="flex h-12 items-center justify-center rounded-[16px] bg-white/[0.06] text-white/55 transition-colors hover:bg-white/10 hover:text-white"
          >
            <MessageCircle className="h-5 w-5" />
          </Link>
        )}

        <Link
          href={data.href}
          className="flex h-12 flex-col items-center justify-center rounded-[16px] bg-white/[0.06] px-1 text-white/70"
          title={data.priceLabel || "Price"}
        >
          <IndianRupee className="h-4 w-4" />
          <span className="mt-0.5 max-w-full truncate text-[8px] font-bold leading-none">
            Price
          </span>
        </Link>

        <button
          type="button"
          aria-label={copied ? "Link copied" : "Copy link"}
          onClick={copyLink}
          className="flex h-12 items-center justify-center rounded-[16px] bg-white/[0.06] text-white/55 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <Copy className={`h-5 w-5 ${copied ? "text-emerald-300" : ""}`} />
        </button>
      </div>
    </article>
  );
}
