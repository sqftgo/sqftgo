"use client";

import {
  DashboardChartBlockSkeleton,
  DashboardFilterBarSkeleton,
  DashboardHeroSkeleton,
  DashboardKpiCardsSkeleton,
  DashboardLaneTabsSkeleton,
  DashboardListRowsSkeleton,
  DashboardPageSkeleton,
  Panel,
  Skeleton,
} from "@/components/ui";

export function DealerAnalyticsSkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={2} />
      <DashboardLaneTabsSkeleton count={3} />
      <DashboardFilterBarSkeleton />
      <DashboardKpiCardsSkeleton count={4} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-[1.35rem] border border-indigo/10 bg-white px-5 py-4">
            <Skeleton className="h-2.5 w-24" />
            <Skeleton className="mt-3 h-8 w-32" />
            <Skeleton className="mt-2 h-3 w-40" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <DashboardChartBlockSkeleton className="lg:col-span-8" />
        <DashboardChartBlockSkeleton className="lg:col-span-4" />
      </div>
      <Panel title="Top sourced listings" description="Ranked by buyer inquiries" padding="none">
        <DashboardListRowsSkeleton rows={6} />
      </Panel>
    </DashboardPageSkeleton>
  );
}

export default DealerAnalyticsSkeleton;
