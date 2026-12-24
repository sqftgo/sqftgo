"use client";

import {
  DashboardFilterBarSkeleton,
  DashboardHeroSkeleton,
  DashboardInventoryCardsSkeleton,
  DashboardLaneTabsSkeleton,
  DashboardPageSkeleton,
} from "@/components/ui";

export function DealerPropertiesSkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={1} />
      <DashboardLaneTabsSkeleton count={3} />
      <DashboardFilterBarSkeleton />
      <DashboardInventoryCardsSkeleton count={6} />
    </DashboardPageSkeleton>
  );
}

export default DealerPropertiesSkeleton;
