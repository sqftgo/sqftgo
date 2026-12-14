import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AlertCircle } from "@/lib/icons/lucide";
import {
  DESTINATIONS,
  destinationSlug,
  destinationsForProvidedCities,
  findDestinationBySlug,
  normalizeDestinationSlug,
} from "@/features/destinations/logic";
import CityPageLayout from "@/features/destinations/components/CityPageLayout";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { listActiveLocations } from "@/lib/server/active-city";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return DESTINATIONS.map((d) => ({ slug: destinationSlug(d.name) }));
}

async function loadCatalog() {
  let locations: { city: string; state: string; coverImageUrl?: string | null; active?: boolean }[] =
    [];
  if (hasSupabaseEnv()) {
    try {
      const supabase = await createClient();
      locations = await listActiveLocations(supabase);
    } catch {
      locations = [];
    }
  }
  return destinationsForProvidedCities(locations);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await loadCatalog();
  const destination = findDestinationBySlug(slug, catalog);
  if (!destination) {
    return { title: { absolute: "Destination Not Found | SqftGo" }, robots: { index: false } };
  }
  const title = `${destination.name} | ${destination.title} | SqftGo`;
  const canonical = `/destinations/${normalizeDestinationSlug(slug)}`;
  return {
    title: { absolute: title },
    description: destination.desc,
    alternates: { canonical },
    openGraph: {
      title,
      description: destination.desc,
      url: canonical,
      images: destination.image ? [{ url: destination.image }] : undefined,
    },
  };
}

export default async function CityDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const catalog = await loadCatalog();
  const destination = findDestinationBySlug(slug, catalog);

  if (!destination) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 min-h-[60vh] bg-cream/30">
        <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="font-serif font-black text-2xl text-indigo mb-2">Destination Not Found</h2>
        <p className="text-sm text-charcoal/70 mb-8 max-w-md text-center">
          The destination &quot;{slug}&quot; you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/destinations"
          className="px-6 py-3 bg-terracotta hover:bg-terracotta-hover text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-colors"
        >
          Back to All Destinations
        </Link>
      </div>
    );
  }

  return (
    <CityPageLayout
      destination={destination}
      providedDestinations={catalog}
    />
  );
}
