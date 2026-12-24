"use client";

import {
  DashboardFormSkeleton,
  DashboardHeroSkeleton,
  DashboardPageSkeleton,
  Skeleton,
} from "@/components/ui";

export function DealerAddPropertySkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={2} />
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-indigo/8 bg-white/70 px-4 py-3.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-2 h-3 w-full" />
            <Skeleton className="mt-1.5 h-3 w-2/3" />
          </div>
        ))}
      </div>
      <Skeleton className="h-3 w-48" />
      <DashboardFormSkeleton steps={6} />
    </DashboardPageSkeleton>
  );
}

export default DealerAddPropertySkeleton;
