"use client";

import { Suspense } from "react";
import { DealerDraftsPage } from "@/features/dealer/components/DealerDraftsPage";
import { DealerDraftsSkeleton } from "@/features/dealer/components/DealerDraftsSkeleton";

export default function DealerDraftsRoutePage() {
  return (
    <Suspense fallback={<DealerDraftsSkeleton />}>
      <DealerDraftsPage />
    </Suspense>
  );
}
