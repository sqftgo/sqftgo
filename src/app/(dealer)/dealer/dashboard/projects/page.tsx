"use client";

import { Suspense } from "react";
import { DealerProjectsManager } from "@/features/dealer/components/DealerProjectsManager";
import { GlobalLoading } from "@/components/ui";

export default function DealerProjectsPage() {
  return (
    <Suspense fallback={<GlobalLoading label="Loading projects…" />}>
      <DealerProjectsManager />
    </Suspense>
  );
}