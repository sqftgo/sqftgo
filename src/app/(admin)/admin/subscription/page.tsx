"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DashboardPageHeader, PageLoader } from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import {
  DealerSubscriptionPanel,
  ServiceSubscriptionPanel,
} from "@/features/admin/components/subscription";
import { cn } from "@/lib/cn";

type SubscriptionLane = "dealers" | "services";

const LANES: Array<{ id: SubscriptionLane; label: string; description: string }> = [
  { id: "dealers", label: "Dealers", description: "Listing packs" },
  { id: "services", label: "Services", description: "Website promotions" },
];

function parseLane(value: string | null): SubscriptionLane {
  return value === "services" ? "services" : "dealers";
}

export default function AdminSubscriptionPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading subscriptions…" />}>
      <SubscriptionContent />
    </React.Suspense>
  );
}

function SubscriptionContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lane = parseLane(searchParams.get("lane"));

  const setLane = (next: SubscriptionLane) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "dealers") params.delete("lane");
    else params.set("lane", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="Catalog"
        title="Subscription"
        description="Paid plans for dealers and service providers — listing packs and website promotions."
      />

      <div
        className="grid grid-cols-2 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Subscription audiences"
      >
        {LANES.map((item) => {
          const active = lane === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setLane(item.id)}
              className={cn(
                "rounded-[1.1rem] px-3 py-3 text-left transition-colors active:scale-[0.99]",
                active
                  ? "bg-terracotta text-white shadow-md shadow-terracotta/20"
                  : "text-charcoal/60 hover:bg-cream/80 hover:text-charcoal"
              )}
            >
              <span className="text-[11px] font-black uppercase tracking-wider">
                {item.label}
              </span>
              <p
                className={cn(
                  "mt-1 text-[10px] font-semibold leading-snug",
                  active ? "text-white/70" : "text-charcoal/40"
                )}
              >
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      {lane === "dealers" ? <DealerSubscriptionPanel /> : <ServiceSubscriptionPanel />}
    </DashboardPage>
  );
}
