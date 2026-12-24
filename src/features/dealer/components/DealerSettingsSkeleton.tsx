"use client";

import {
  DashboardHeroSkeleton,
  DashboardPageSkeleton,
  DashboardSettingsLayoutSkeleton,
} from "@/components/ui";

export function DealerSettingsSkeleton() {
  return (
    <DashboardPageSkeleton>
      <DashboardHeroSkeleton actions={2} />
      <DashboardSettingsLayoutSkeleton navItems={5} />
    </DashboardPageSkeleton>
  );
}

export default DealerSettingsSkeleton;
