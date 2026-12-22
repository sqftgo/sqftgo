"use client";

import { Suspense } from "react";
import { DealerPropertiesManager } from "@/features/dealer/components/DealerPropertiesManager";
import { GlobalLoading } from "@/components/ui";

export default function DealerPropertiesPage() {
  return (
    <Suspense fallback={<GlobalLoading label="Loading properties…" />}>
      <DealerPropertiesManager />
    </Suspense>
  );
}