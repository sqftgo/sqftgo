"use client";

import { DashboardPage } from "@/components/layout/DashboardPage";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";

export function DashboardHeroSkeleton({ actions = 2 }: { actions?: number }) {
  return (
    <section className="relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-sand/40 px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl space-y-3">
          <Skeleton className="h-2.5 w-28" />
          <Skeleton className="h-9 w-64 sm:h-10 sm:w-80" />
          <Skeleton className="h-4 w-full max-w-md" />
          <Skeleton className="h-4 w-2/3 max-w-sm" />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {Array.from({ length: actions }, (_, i) => (
            <Skeleton key={i} className="h-10 w-28 rounded-xl" />
          ))}
        </div>
      </div>
    </section>
  );
}

export function DashboardLaneTabsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div
      className={cn(
        "grid gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm",
        count === 3
          ? "grid-cols-3"
          : count === 5
            ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
            : count >= 4
              ? "grid-cols-2 lg:grid-cols-4"
              : "grid-cols-2"
      )}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-[1.1rem] px-3 py-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-2 h-2.5 w-28" />
        </div>
      ))}
    </div>
  );
}

export function DashboardKpiCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-2xl border border-indigo/10 bg-white p-5">
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="mt-3 h-8 w-14" />
          <Skeleton className="mt-2 h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

export function DashboardListRowsSkeleton({
  rows = 5,
  withThumb = true,
}: {
  rows?: number;
  withThumb?: boolean;
}) {
  return (
    <ul className="divide-y divide-indigo/5">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-4 px-5 py-4">
          {withThumb ? <Skeleton className="h-12 w-12 shrink-0 rounded-2xl" /> : null}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-5 w-14 shrink-0 rounded-full" />
        </li>
      ))}
    </ul>
  );
}

export function DashboardFilterBarSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <Skeleton className="h-3 w-28" />
      <div className="flex gap-2">
        <Skeleton className="h-10 w-32 rounded-xl" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
    </div>
  );
}

export function DashboardChartBlockSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-[1.35rem] border border-indigo/10 bg-white p-5", className)}>
      <Skeleton className="h-3 w-32" />
      <Skeleton className="mt-2 h-2.5 w-48" />
      <Skeleton className="mt-6 h-48 w-full rounded-2xl" />
    </div>
  );
}

export function DashboardInventoryCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)]"
        >
          <Skeleton className="h-44 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-2.5 w-24" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <div className="flex items-end justify-between border-t border-indigo/5 pt-3">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
            <div className="flex gap-2 pt-1">
              <Skeleton className="h-9 flex-1 rounded-xl" />
              <Skeleton className="h-9 w-24 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardFormSkeleton({ steps = 6 }: { steps?: number }) {
  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <div className="flex flex-row gap-3 overflow-x-auto pb-3 lg:col-span-3 lg:flex-col lg:overflow-visible lg:pb-0">
        {Array.from({ length: steps }, (_, i) => (
          <div
            key={i}
            className="flex w-auto shrink-0 items-center gap-3 rounded-2xl border border-sand bg-white px-4 py-3.5 lg:w-full"
          >
            <Skeleton className="h-8 w-8 shrink-0 rounded-xl" />
            <div className="hidden min-w-0 flex-1 space-y-2 sm:block">
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-2 w-28" />
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-5 rounded-3xl border border-indigo/10 bg-white/80 p-6 shadow-sm md:p-8 lg:col-span-9">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-64" />
        <Skeleton className="h-11 w-full" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <Skeleton className="h-28 w-full" />
        <div className="flex items-center justify-between border-t border-sand/50 pt-6">
          <Skeleton className="h-10 w-24 rounded-xl" />
          <div className="flex gap-3">
            <Skeleton className="h-10 w-28 rounded-xl" />
            <Skeleton className="h-10 w-24 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardLeadCardsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex flex-col gap-4 rounded-[1.35rem] border border-indigo/10 bg-white p-4 md:flex-row md:items-center md:p-5"
        >
          <div className="flex min-w-0 flex-1 gap-4">
            <Skeleton className="h-12 w-12 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-2.5 w-40" />
              <Skeleton className="h-3 w-full max-w-lg" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20 rounded-xl" />
            <Skeleton className="h-9 w-9 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSettingsLayoutSkeleton({ navItems = 5 }: { navItems?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <aside className="lg:col-span-4 xl:col-span-3">
        <div className="space-y-1 rounded-[1.5rem] border border-indigo/10 bg-white p-2 shadow-sm">
          {Array.from({ length: navItems }, (_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-2xl px-3 py-3">
              <Skeleton className="h-8 w-8 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-2.5 w-28" />
              </div>
            </div>
          ))}
        </div>
      </aside>
      <div className="space-y-4 rounded-[1.5rem] border border-indigo/10 bg-white p-6 shadow-sm lg:col-span-8 xl:col-span-9">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-64" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-32 rounded-xl" />
      </div>
    </div>
  );
}

export function DashboardPageSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <DashboardPage>
      <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading">
        {children}
      </div>
    </DashboardPage>
  );
}
