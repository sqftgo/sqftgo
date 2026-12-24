"use client";

import { Suspense } from "react";
import { DealerProjectsManager } from "@/features/dealer/components/DealerProjectsManager";
import { DealerProjectsSkeleton } from "@/features/dealer/components/DealerProjectsSkeleton";

export default function DealerProjectsPage() {
  return (
    <Suspense fallback={<DealerProjectsSkeleton />}>
      <DealerProjectsManager />
    </Suspense>
  );
}
