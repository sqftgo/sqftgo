"use client";

import { useEffect, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { PropertyForm, type PropertyFormSubmitData } from "@/features/properties";
import { Alert, Button, EmptyState, Panel } from "@/components/ui";
import { DealerAddPropertySkeleton } from "@/features/dealer/components/DealerAddPropertySkeleton";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { listingPlanApi } from "@/services/listing-plans";
import { BuyListingPlanButton } from "@/features/payments/BuyListingPlanButton";
import { ROUTES } from "@/constants/routes";
import { ApiError } from "@/lib/api/client";
import type { DealerListingQuotaView, ListingPlan } from "@/types/listing-plan";
import { CheckCircle2, FileText, MapPin, ImageIcon } from "@/lib/icons/lucide";

const CHECKLIST = [
  {
    icon: MapPin,
    title: "Exact map pin",
    body: "Search the address and drop the pin so the Property Profile map matches the site.",
  },
  {
    icon: ImageIcon,
    title: "Real photos",
    body: "Upload at least one genuine photo — stock placeholders are blocked on publish.",
  },
  {
    icon: CheckCircle2,
    title: "Profile-ready facts",
    body: "Nearby landmarks, size, price, and residential BHK/baths feed the public profile.",
  },
] as const;

export default function AddPropertyPage() {
  const { addProperty, addLog, userEmail } = useApp();
  const [quota, setQuota] = useState<DealerListingQuotaView | null>(null);
  const [plans, setPlans] = useState<ListingPlan[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshQuota = async () => {
    const [nextQuota, nextPlans] = await Promise.all([
      listingPlanApi.getQuota(),
      listingPlanApi.listActive(),
    ]);
    setQuota(nextQuota);
    setPlans(nextPlans);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await refreshQuota();
      } catch (err) {
        if (!cancelled) {
          handleClientError(err, { fallback: "Unable to check listing slots" });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (data: PropertyFormSubmitData) => {
    try {
      await addProperty({
        title: data.title,
        type: data.type,
        purpose: data.purpose,
        description: data.description,
        city: data.city,
        state: data.state,
        country: data.country,
        locality: data.locality,
        formattedAddress: data.formattedAddress,
        placeId: data.placeId,
        latitude: data.latitude,
        longitude: data.longitude,
        pinAdjusted: data.pinAdjusted,
        nearbyHospital: data.nearbyHospital,
        nearbySchool: data.nearbySchool,
        nearbyTransportation: data.nearbyTransportation,
        size: data.size,
        bhk: data.bhk,
        bathrooms: data.bathrooms,
        parking: data.parking,
        yearBuilt: data.yearBuilt,
        furnished: data.furnished,
        price: data.price,
        priceBreakdown: data.priceBreakdown,
        amenities: data.amenities,
        images: data.images,
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        reraId: data.reraId,
        reraApproved: data.reraApproved,
        status: data.status,
      });
      addLog({
        action: data.status === "Draft" ? "Property Draft Saved" : "Property Added",
        performedBy: userEmail,
        role: "Dealer",
        target: data.title,
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === "LISTING_QUOTA") {
        await refreshQuota().catch(() => undefined);
      }
      throw err;
    }
  };

  if (loading) {
    return <DealerAddPropertySkeleton />;
  }

  if (quota?.atCap && !quota.unlimited) {
    return (
      <DashboardPage maxWidth="2xl" className="space-y-6">
        <EmptyState
          title="Listing slots used"
          description={`You have used ${quota.used} of ${quota.quota} slots (including ${quota.free} free). Buy a pack to list more properties.`}
        >
          <Link href={ROUTES.dealerSubscription}>
            <Button>View listing packs</Button>
          </Link>
        </EmptyState>
        {plans.length > 0 ? (
          <Panel title="Buy more slots" rounded="3xl" padding="lg">
            <div className="space-y-4">
              {plans.map((plan) => (
                <div key={plan.id} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-charcoal">{plan.name}</p>
                    <p className="text-xs font-semibold text-charcoal/50">
                      +{plan.slots} listings · ₹{plan.priceInr}
                    </p>
                  </div>
                  <div className="w-40">
                    <BuyListingPlanButton plan={plan} onPaid={() => void refreshQuota()} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        ) : null}
      </DashboardPage>
    );
  }

  return (
    <DashboardPage className="space-y-5">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-sand/35 px-5 py-6 shadow-[0_18px_40px_-28px_rgba(28,36,64,0.4)] sm:px-8 sm:py-7">
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-terracotta">
              List accurately
            </p>
            <h1 className="mt-2 font-serif text-2xl font-black tracking-tight text-indigo text-balance sm:text-3xl">
              Add Property
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              Walk through title, location pin, pricing, amenities, and photos so the public
              Property Profile stays complete. Save a draft anytime — publish only when profile
              fields are ready.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={ROUTES.dealerDrafts}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo/15 bg-white px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-indigo hover:bg-indigo/5"
            >
              <FileText className="h-3.5 w-3.5" />
              Open drafts
            </Link>
            <Link
              href={ROUTES.dealerProperties}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo/10 px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-charcoal/60 hover:bg-cream"
            >
              My Properties
            </Link>
          </div>
        </div>

        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          {CHECKLIST.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-indigo/8 bg-white/70 px-4 py-3.5"
              >
                <div className="flex items-center gap-2 text-indigo">
                  <Icon className="h-4 w-4" />
                  <p className="text-[11px] font-black uppercase tracking-wider">{item.title}</p>
                </div>
                <p className="mt-1.5 text-[11px] font-semibold leading-relaxed text-charcoal/50">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {error ? <Alert variant="warning" title="Quota check failed" description={error} /> : null}
      {quota ? (
        <p className="text-xs font-bold uppercase tracking-wider text-charcoal/45">
          {quota.unlimited
            ? `Slots used: ${quota.used} · unlimited included cap`
            : `Slots left: ${quota.remaining} of ${quota.quota}`}
        </p>
      ) : null}

      <PropertyForm
        mode="create"
        onSubmit={handleSubmit}
        returnPath={ROUTES.dealerProperties}
      />
    </DashboardPage>
  );
}
