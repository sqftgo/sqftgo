"use client";

import { DashboardPage } from "@/components/layout/DashboardPage";
import { DashboardHeroSkeleton, Panel, Skeleton } from "@/components/ui";

/** Layout-matched placeholder for dealer Overview while listings, leads, visits, and quota load. */
export function DealerOverviewSkeleton() {
  return (
    <DashboardPage className="space-y-7">
      <DashboardHeroSkeleton />

      <section className="overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`px-5 py-5 ${i > 0 ? "lg:border-l lg:border-indigo/8" : ""} ${
                i >= 2 ? "border-t border-indigo/8 lg:border-t-0" : ""
              }`}
            >
              <Skeleton className="h-2.5 w-14" />
              <Skeleton className="mt-3 h-8 w-12" />
              <Skeleton className="mt-2 h-3 w-20" />
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <Panel title="Inventory" description="Recent listings across every status" padding="none">
            <ul className="divide-y divide-indigo/5">
              {[0, 1, 2, 3, 4].map((i) => (
                <li key={i} className="flex items-center gap-4 px-5 py-4">
                  <Skeleton className="h-14 w-14 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <div className="shrink-0 space-y-2">
                    <Skeleton className="ml-auto h-4 w-16" />
                    <Skeleton className="ml-auto h-5 w-14 rounded-full" />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <aside className="flex flex-col gap-5 xl:col-span-5">
          <Panel title="Site tours" description="Confirm or track upcoming visits" padding="md">
            <ul className="space-y-2.5">
              {[0, 1, 2].map((i) => (
                <li key={i} className="rounded-2xl border border-indigo/8 bg-cream/40 px-3.5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-2.5 w-24" />
                      <Skeleton className="h-2.5 w-36" />
                    </div>
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Account" padding="md">
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-2xl border border-indigo/8 bg-cream/35 px-3.5 py-3"
                >
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-2.5 w-40" />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </aside>
      </div>

      <Panel title="Buyer leads" description="Latest messages across your listings" padding="none">
        <ul className="divide-y divide-indigo/5">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex items-start gap-3.5 px-5 py-4">
              <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-2.5 w-36" />
                <Skeleton className="h-3 w-full max-w-lg" />
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </DashboardPage>
  );
}

export default DealerOverviewSkeleton;
