"use client";

import {
  DashboardHeroSkeleton,
  DashboardInventoryCardsSkeleton,
  DashboardLaneTabsSkeleton,
  DashboardPageSkeleton,
} from "@/components/ui";

export function DealerProjectsSkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={1} />
      <DashboardLaneTabsSkeleton count={3} />
      <DashboardInventoryCardsSkeleton count={6} />
    </DashboardPageSkeleton>
  );
}

export default DealerProjectsSkeleton;
