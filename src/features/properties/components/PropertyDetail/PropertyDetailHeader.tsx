"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import type { Property } from "@/types";
import { formatIndianCurrency } from "@/lib/format";
import { ArrowLeft, Heart, MapPin, Share2 } from "@/lib/icons/lucide";

interface PropertyDetailHeaderProps {
  property: Property;
  isSaved: boolean;
  onToggleFavorite: (id: string) => void;
  /** When "nav", render back control only; when "price", render title/price block. */
  variant: "nav" | "price";
}

export function PropertyDetailHeader({
  property,
  isSaved,
  onToggleFavorite,
  variant,
}: PropertyDetailHeaderProps) {
  const router = useRouter();
  const [isCopied, setIsCopied] = useState(false);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: property.title,
          url: window.location.href,
        });
        return;
      }
    } catch {
      /* fall through to clipboard */
    }
    await navigator.clipboard.writeText(window.location.href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 3000);
  };

  const isRent = property.purpose === "rent" || property.purpose === "lease";
  const perSqftRate =
    property.size > 0 ? Math.round(property.price / property.size) : null;
  const locationLine = [property.locality, property.city, property.state || "Bharat"]
    .filter(Boolean)
    .join(", ");

  if (variant === "nav") {
    return (
      <div className="mb-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="group flex items-center gap-1.5 text-xs font-black text-charcoal/65 transition-colors hover:text-indigo cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          <span>BACK</span>
        </button>
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => onToggleFavorite(property.id)}
            className={`rounded-xl border p-2.5 transition-all cursor-pointer ${
              isSaved
                ? "border-rose-500/20 bg-rose-500/10 text-rose-500"
                : "border-sand bg-white text-charcoal/80"
            }`}
            aria-label={isSaved ? "Remove from saved" : "Save property"}
          >
            <Heart className={`h-4 w-4 ${isSaved ? "fill-rose-500" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="rounded-xl border border-sand bg-white p-2.5 text-charcoal/80 cursor-pointer"
            aria-label="Share listing"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8 flex flex-col justify-between gap-6 border-b border-sand pb-6 lg:flex-row lg:items-start">
      <div className="flex max-w-3xl flex-col gap-3 text-left">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg px-3.5 py-1 text-[10px] font-black uppercase tracking-wider text-white shadow-sm ${
              property.purpose === "buy" || property.purpose === "sell"
                ? "bg-indigo"
                : "bg-terracotta"
            }`}
          >
            For {property.purpose === "buy" || property.purpose === "sell" ? "Sale" : "Rent"}
          </span>
          <span className="rounded-lg border border-indigo/10 bg-indigo/5 px-3.5 py-1 text-[10px] font-black uppercase tracking-wider text-indigo">
            {property.type}
          </span>
          {property.reraId || property.reraApproved ? (
            <span className="rounded-lg border border-emerald-100 bg-emerald-50 px-3.5 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-800">
              {property.reraId ? `RERA ${property.reraId}` : "RERA Approved"}
            </span>
          ) : null}
          {property.featured ? (
            <span className="rounded-lg border border-gold/40 bg-gold-soft px-3.5 py-1 text-[10px] font-black uppercase tracking-wider text-indigo">
              Featured
            </span>
          ) : null}
        </div>

        <h1 className="font-serif text-2xl font-black leading-tight text-indigo md:text-3xl lg:text-4xl">
          {property.title}
        </h1>

        <div className="flex items-start gap-1.5 text-sm font-bold text-charcoal/70">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" />
          <span>
            {property.formattedAddress?.trim() || locationLine}
          </span>
        </div>
      </div>

      <div className="flex min-w-[240px] shrink-0 flex-col gap-4 rounded-2xl border border-sand bg-cream p-5 text-left sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-end lg:border-none lg:bg-transparent lg:p-0 lg:text-right">
        <div className="flex flex-col">
          <span className="text-[9px] font-extrabold uppercase tracking-widest text-charcoal/40">
            Asking Price
          </span>
          <span className="mt-0.5 font-serif text-3xl font-black leading-none text-terracotta">
            {formatIndianCurrency(property.price, property.purpose)}
          </span>
          {!isRent && perSqftRate != null ? (
            <span className="mt-1.5 block text-[10px] font-bold uppercase tracking-wider text-charcoal/50">
              ₹{perSqftRate.toLocaleString("en-IN")} / sq.ft.
            </span>
          ) : null}
        </div>

        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={() => onToggleFavorite(property.id)}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border px-5 py-3.5 text-sm font-bold transition-all ${
              isSaved
                ? "border-rose-500/20 bg-rose-500/10 text-rose-500 hover:bg-rose-500/15"
                : "border-sand bg-white text-charcoal/80 hover:bg-sand/30"
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? "fill-rose-500 text-rose-500" : "text-charcoal/70"}`} />
            <span>{isSaved ? "Saved" : "Save"}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-sand bg-white px-4 py-2.5 text-xs font-bold text-charcoal transition-colors hover:border-terracotta/30 hover:bg-cream/45 active:scale-95"
          >
            <Share2 className="h-4 w-4 text-charcoal/70" />
            <span>{isCopied ? "Link Copied!" : "Share"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
