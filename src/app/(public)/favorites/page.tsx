"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { EmptyState } from "@/components/ui";
import { PropertyCard } from "@/features/properties";
import { propertyService } from "@/services";
import type { Property } from "@/types";
import { Heart } from "@/lib/icons/lucide";
import { motion } from "framer-motion";

export default function FavoritesPage() {
  const router = useRouter();
  const { properties, favorites, favoritesReady, propertiesReady } = useApp();
  const [resolved, setResolved] = useState<Property[]>([]);
  const [loadingMissing, setLoadingMissing] = useState(false);

  useEffect(() => {
    if (!favoritesReady || !propertiesReady) return;

    let cancelled = false;
    const fromList = properties.filter((p) => favorites.includes(p.id));
    const foundIds = new Set(fromList.map((p) => p.id));
    const missingIds = favorites.filter((id) => !foundIds.has(id));

    if (missingIds.length === 0) {
      setResolved(fromList);
      setLoadingMissing(false);
      return;
    }

    setLoadingMissing(true);
    void (async () => {
      const fetched = await Promise.all(
        missingIds.map(async (id) => {
          try {
            return await propertyService.getById(id);
          } catch {
            return null;
          }
        })
      );
      if (cancelled) return;
      const extras = fetched.filter((p): p is Property => Boolean(p && p.status === "Active"));
      setResolved([...fromList, ...extras]);
      setLoadingMissing(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [favorites, favoritesReady, properties, propertiesReady]);

  const waiting = !favoritesReady || !propertiesReady || loadingMissing;

  return (
    <div className="container mx-auto px-4 md:px-6 max-w-7xl pb-20 pt-6 flex-1 flex flex-col">
      <div className="flex flex-col gap-1.5 text-left mb-8 border-b border-sand pb-5">
        <div className="flex items-center gap-2.5 text-terracotta">
          <Heart className="w-5 h-5 fill-current" />
          <span className="text-[10px] font-extrabold uppercase tracking-widest font-sans">
            Saved Listings
          </span>
        </div>
        <h1 className="text-3xl font-serif font-black text-indigo tracking-tight">
          Your Shortlist
        </h1>
        <p className="text-sm text-charcoal/65 mt-1 font-sans">
          Browse and manage your saved heritage havelis, luxury lakeview villas, and premium commercial plots.
        </p>
      </div>

      {waiting ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16">
          <div className="mb-4 h-10 w-10 rounded-full border-2 border-terracotta border-t-transparent animate-spin" />
          <p className="text-sm font-semibold text-charcoal/60">Loading your shortlist…</p>
        </div>
      ) : resolved.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-10">
          <EmptyState
            title="No Shortlisted Properties"
            description="Start exploring properties across Bharat and click the heart icon on any listing card to save it here."
            actionLabel="Browse Listings"
            onAction={() => router.push("/listings")}
            icon={<Heart className="w-8 h-8 text-terracotta/40" />}
          />
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {resolved.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
