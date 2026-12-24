"use client";

import {
  DashboardHeroSkeleton,
  DashboardLaneTabsSkeleton,
  DashboardPageSkeleton,
  Skeleton,
} from "@/components/ui";

export function DealerProfileSkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={3} />
      <div className="rounded-[1.35rem] border border-indigo/10 bg-white px-5 py-4">
        <Skeleton className="h-2.5 w-36" />
        <Skeleton className="mt-3 h-2 w-full rounded-full" />
      </div>
      <DashboardLaneTabsSkeleton count={5} />
      <div className="space-y-4 rounded-[1.5rem] border border-indigo/10 bg-white p-6">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-11 w-full" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <Skeleton className="h-24 w-full" />
      </div>
    </DashboardPageSkeleton>
  );
}

export default DealerProfileSkeleton;
