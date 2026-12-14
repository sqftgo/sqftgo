"use client";

import { Suspense } from "react";
import { DealerDraftsPage } from "@/features/dealer/components/DealerDraftsPage";
import { GlobalLoading } from "@/components/ui";

export default function DealerDraftsRoutePage() {
  return (
    <Suspense fallback={<GlobalLoading label="Loading drafts…" />}>
      <DealerDraftsPage />
    </Suspense>
  );
}
