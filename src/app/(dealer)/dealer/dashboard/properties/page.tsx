"use client";

import { Suspense } from "react";
import { DealerPropertiesManager } from "@/features/dealer/components/DealerPropertiesManager";
import { DealerPropertiesSkeleton } from "@/features/dealer/components/DealerPropertiesSkeleton";

export default function DealerPropertiesPage() {
  return (
    <Suspense fallback={<DealerPropertiesSkeleton />}>
      <DealerPropertiesManager />
    </Suspense>
  );
}