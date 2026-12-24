"use client";

import {
  DashboardFilterBarSkeleton,
  DashboardHeroSkeleton,
  DashboardLaneTabsSkeleton,
  DashboardLeadCardsSkeleton,
  DashboardPageSkeleton,
} from "@/components/ui";

export function DealerLeadsSkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={2} />
      <DashboardLaneTabsSkeleton count={2} />
      <DashboardFilterBarSkeleton />
      <DashboardLeadCardsSkeleton rows={5} />
    </DashboardPageSkeleton>
  );
}

export default DealerLeadsSkeleton;
