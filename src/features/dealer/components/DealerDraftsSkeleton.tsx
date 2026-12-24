"use client";

import {
  DashboardHeroSkeleton,
  DashboardLaneTabsSkeleton,
  DashboardListRowsSkeleton,
  DashboardPageSkeleton,
} from "@/components/ui";

export function DealerDraftsSkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={1} />
      <DashboardLaneTabsSkeleton count={2} />
      <div className="overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-sm">
        <DashboardListRowsSkeleton rows={6} />
      </div>
    </DashboardPageSkeleton>
  );
}

export default DealerDraftsSkeleton;
