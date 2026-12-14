"use client";

import { useMemo } from "react";
import { useApp } from "@/context/AppContext";
import { findMyServiceProfile } from "@/features/services";
import { ServiceWebsitePromotionPanel } from "@/features/services/components/ServiceWebsitePromotionPanel";
import { DashboardPage } from "@/components/layout/DashboardPage";

export default function ServiceManagePromotionPage() {
  const { directoryProfiles, userProfile, userEmail } = useApp();

  const profile = useMemo(
    () => findMyServiceProfile(directoryProfiles, userProfile?.id, userEmail),
    [directoryProfiles, userProfile?.id, userEmail]
  );

  if (!profile) return null;

  return (
    <DashboardPage className="space-y-6 py-6 pb-12 md:py-8">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-terracotta">
          Monetization
        </p>
        <h1 className="mt-1 font-serif text-3xl font-black text-indigo">Website promotion</h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold text-charcoal/60">
          Unlock a Visit Website button on your public profile so customers can reach your
          official site.
        </p>
      </div>
      <ServiceWebsitePromotionPanel profile={profile} />
    </DashboardPage>
  );
}
