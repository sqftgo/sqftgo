"use client";

import {
  DashboardHeroSkeleton,
  DashboardKpiCardsSkeleton,
  DashboardLaneTabsSkeleton,
  DashboardListRowsSkeleton,
  DashboardPageSkeleton,
  Panel,
  Skeleton,
} from "@/components/ui";

export function DealerBillingSkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={2} />
      <DashboardLaneTabsSkeleton count={4} />
      <Panel padding="lg" rounded="3xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Skeleton className="h-11 w-11 rounded-2xl" />
            <div className="space-y-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </Panel>
      <DashboardKpiCardsSkeleton count={4} />
      <Panel title="Recent payments" padding="none" rounded="3xl">
        <DashboardListRowsSkeleton rows={4} withThumb={false} />
      </Panel>
    </DashboardPageSkeleton>
  );
}

export default DealerBillingSkeleton;
