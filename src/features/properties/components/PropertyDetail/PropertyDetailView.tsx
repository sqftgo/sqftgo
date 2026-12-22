"use client";

import React from "react";
import type { Property } from "@/types";
import { PropertyDetailHeader } from "./PropertyDetailHeader";
import { PropertyDetailGallery } from "./PropertyDetailGallery";
import { PropertyDetailInfo } from "./PropertyDetailInfo";
import {
  PropertyDetailSidebar,
  PropertyDetailMobileContact,
} from "./PropertyDetailSidebar";
import { BedDouble, Bath, Car, Square, CalendarDays } from "@/lib/icons/lucide";

interface PropertyDetailViewProps {
  property: Property;
  isSaved: boolean;
  onToggleFavorite: (id: string) => void;
  similarProperties: Property[];
}

function QuickFacts({ property }: { property: Property }) {
  const facts = [
    property.bhk != null
      ? { label: "BHK", value: String(property.bhk), icon: BedDouble }
      : null,
    property.bathrooms != null
      ? { label: "Baths", value: String(property.bathrooms), icon: Bath }
      : null,
    property.size
      ? { label: "Sq.ft.", value: property.size.toLocaleString("en-IN"), icon: Square }
      : null,
    property.parking != null
      ? { label: "Parking", value: String(property.parking), icon: Car }
      : null,
    property.yearBuilt
      ? { label: "Built", value: String(property.yearBuilt), icon: CalendarDays }
      : null,
    property.furnished
      ? { label: "Furnishing", value: property.furnished, icon: null }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }> | null;
  }>;

  if (facts.length === 0) return null;

  return (
    <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {facts.map((fact) => {
        const Icon = fact.icon;
        return (
          <div
            key={fact.label}
            className="flex items-center gap-3 rounded-2xl border border-sand bg-white px-4 py-3 shadow-sm"
          >
            {Icon ? (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo/10 bg-indigo/5 text-indigo">
                <Icon className="h-4 w-4" />
              </div>
            ) : null}
            <div className="min-w-0 text-left">
              <p className="text-[9px] font-bold uppercase tracking-widest text-charcoal/40">
                {fact.label}
              </p>
              <p className="truncate text-xs font-black text-charcoal">{fact.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PropertyDetailView({
  property,
  isSaved,
  onToggleFavorite,
  similarProperties,
}: PropertyDetailViewProps) {
  return (
    <div className="container mx-auto max-w-7xl px-4 pb-24 pt-6 md:px-6 lg:pb-20">
      <PropertyDetailHeader
        property={property}
        isSaved={isSaved}
        onToggleFavorite={onToggleFavorite}
        variant="nav"
      />

      {/* Identity first, then photos — mirrors how listing content is managed */}
      <PropertyDetailHeader
        property={property}
        isSaved={isSaved}
        onToggleFavorite={onToggleFavorite}
        variant="price"
      />

      <PropertyDetailGallery property={property} />
      <QuickFacts property={property} />

      <div className="grid grid-cols-1 items-start gap-8 text-left lg:grid-cols-12">
        <PropertyDetailInfo
          property={property}
          similarProperties={similarProperties}
        />
        <PropertyDetailSidebar property={property} />
      </div>

      <PropertyDetailMobileContact property={property} />
    </div>
  );
}
