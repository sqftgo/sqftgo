"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  MapPin,
  ChevronLeft,
  ChevronRight,
  BedDouble,
  Bath,
  Maximize2,
} from "@/lib/icons/lucide";
import type { Property } from "@/types";
import { useApp } from "@/context/AppContext";
import { formatIndianCurrency } from "@/lib/format";

export { formatIndianCurrency } from "@/lib/format";

interface PropertyCardProps {
  property: Property;
  onSelect?: (property: Property) => void;
  layout?: "grid" | "list";
  isFavorite?: boolean;
  onToggleFavorite?: (propertyId: string) => void;
}

function purposeLabel(purpose: Property["purpose"]) {
  if (purpose === "buy" || purpose === "sell") return "For Sale";
  if (purpose === "rent") return "For Rent";
  return "For Lease";
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onSelect,
  layout = "grid",
  isFavorite: isFavoriteProp,
  onToggleFavorite,
}) => {
  const { favorites, toggleFavorite } = useApp();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const isFavorite = isFavoriteProp ?? favorites.includes(property.id);
  const handleToggleFavorite = () => {
    if (onToggleFavorite) onToggleFavorite(property.id);
    else toggleFavorite(property.id);
  };

  const imageSrc = property.images[currentImageIndex] || "/indian_heritage_hero_bg.png";
  const imageCount = property.images.length;
  const price = formatIndianCurrency(property.price, property.purpose);
  const isListLayout = layout === "list";
  const baths = property.bathrooms && property.bathrooms > 0 ? property.bathrooms : null;

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (imageCount < 2) return;
    setCurrentImageIndex((prev) => (prev + 1) % imageCount);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (imageCount < 2) return;
    setCurrentImageIndex((prev) => (prev - 1 + imageCount) % imageCount);
  };

  return (
    <article
      className={`group relative flex h-full w-full overflow-hidden bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] ${
        isListLayout
          ? "flex-col md:flex-row rounded-3xl"
          : "flex-col rounded-3xl"
      }`}
    >
      <div
        className={`relative overflow-hidden bg-sand/40 ${
          isListLayout
            ? "w-full md:w-[42%] md:min-w-[240px] h-52 md:h-auto flex-shrink-0"
            : "aspect-[4/3] w-full shrink-0"
        }`}
      >
        <Link
          href={`/property/${property.id}`}
          className="absolute inset-0 z-[1]"
          aria-label={`View ${property.title}`}
        />
        <Image
          src={imageSrc}
          alt={property.title}
          fill
          sizes={
            isListLayout
              ? "(max-width: 768px) 100vw, 40vw"
              : "(max-width: 768px) 90vw, 340px"
          }
          className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-charcoal/70 to-transparent"
        />

        <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
          <span className="rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-indigo shadow-sm">
            {purposeLabel(property.purpose)}
          </span>
          {property.featured ? (
            <span className="rounded-lg bg-terracotta px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              Featured
            </span>
          ) : null}
        </div>

        <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
          {onSelect ? (
            <button
              suppressHydrationWarning
              type="button"
              aria-label="Show on map"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSelect(property);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-terracotta shadow-sm cursor-pointer"
            >
              <MapPin className="h-4 w-4" />
            </button>
          ) : null}
          <button
            suppressHydrationWarning
            type="button"
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={isFavorite}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleToggleFavorite();
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-full shadow-sm cursor-pointer ${
              isFavorite
                ? "bg-terracotta text-white"
                : "bg-white/95 text-charcoal hover:text-terracotta"
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </button>
        </div>

        {imageCount > 1 ? (
          <>
            <div className="absolute inset-y-0 left-0 z-10 flex items-center pl-2 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                suppressHydrationWarning
                type="button"
                aria-label="Previous image"
                onClick={prevImage}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-charcoal shadow-sm cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
            <div className="absolute inset-y-0 right-0 z-10 flex items-center pr-2 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                suppressHydrationWarning
                type="button"
                aria-label="Next image"
                onClick={nextImage}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-charcoal shadow-sm cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </>
        ) : null}

        <div className="absolute bottom-0 left-0 right-0 z-10 p-4 text-white">
          <p className="font-serif text-xl font-black tracking-tight sm:text-2xl">{price}</p>
          {property.reraApproved ? (
            <p className="mt-0.5 text-[11px] font-semibold text-white/75">RERA registered</p>
          ) : null}
        </div>
      </div>

      <div
        className={`flex min-h-0 min-w-0 flex-1 flex-col bg-white text-left ${
          isListLayout ? "p-5 md:p-6" : "p-4 sm:p-5"
        }`}
      >
        <Link href={`/property/${property.id}`} className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta">
            {property.type}
            <span className="text-charcoal/30"> · </span>
            {property.city}
          </p>
          <h3 className="mt-1.5 min-h-[2.5rem] font-serif text-[17px] font-black leading-snug tracking-tight text-charcoal line-clamp-2 group-hover:text-indigo transition-colors sm:text-lg">
            {property.title}
          </h3>
          <p className="mt-1.5 flex min-h-[1.25rem] items-center gap-1.5 text-[13px] font-medium text-charcoal/55">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta" />
            <span className="truncate">{property.locality}</span>
          </p>
        </Link>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-sand bg-cream/50 px-2 py-3">
          <div className="flex flex-col items-center gap-1 text-center">
            <BedDouble className="h-3.5 w-3.5 text-indigo" />
            <span className="text-[10px] font-medium text-charcoal/45">Beds</span>
            <span className="text-[12px] font-bold text-charcoal">
              {property.bhk ? `${property.bhk}` : "—"}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1 border-x border-sand text-center">
            <Bath className="h-3.5 w-3.5 text-indigo" />
            <span className="text-[10px] font-medium text-charcoal/45">Baths</span>
            <span className="text-[12px] font-bold text-charcoal">{baths ?? "—"}</span>
          </div>
          <div className="flex flex-col items-center gap-1 text-center min-w-0">
            <Maximize2 className="h-3.5 w-3.5 text-indigo" />
            <span className="text-[10px] font-medium text-charcoal/45">Area</span>
            <span className="max-w-full truncate text-[12px] font-bold text-charcoal">
              {property.size} sqft
            </span>
          </div>
        </div>

        <div className="mt-auto pt-4">
          <Link
            href={`/property/${property.id}`}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-indigo text-[13px] font-bold text-white transition-colors hover:bg-indigo-hover active:scale-[0.99]"
          >
            View Detail
          </Link>
        </div>
      </div>
    </article>
  );
};

export default PropertyCard;
