/** Dealer inventory lanes shown on My Properties / My Projects. */
export type InventoryLane = "posted" | "draft" | "review";

export const INVENTORY_LANES: Array<{
  id: InventoryLane;
  label: string;
  description: string;
}> = [
  {
    id: "posted",
    label: "Posted",
    description: "Live on SqftGo",
  },
  {
    id: "draft",
    label: "Draft",
    description: "Not submitted yet",
  },
  {
    id: "review",
    label: "Under Review",
    description: "Pending or needs changes",
  },
];

const PROPERTY_LANE_STATUSES: Record<InventoryLane, string[]> = {
  posted: ["Active", "Sold", "Rented"],
  draft: ["Draft"],
  review: ["Pending Review", "Rejected"],
};

const PROJECT_LANE_STATUSES: Record<InventoryLane, string[]> = {
  posted: ["Active", "Sold"],
  draft: ["Draft"],
  review: ["Pending Review", "Rejected"],
};

export function parseInventoryLane(
  value: string | null | undefined,
  fallback: InventoryLane = "posted"
): InventoryLane {
  if (value === "posted" || value === "draft" || value === "review") return value;
  // Legacy ?status=Draft deep links
  if (value === "Draft") return "draft";
  if (value === "Pending Review" || value === "Rejected") return "review";
  if (value === "Active" || value === "Sold" || value === "Rented") return "posted";
  return fallback;
}

export function propertyMatchesLane(
  status: string,
  lane: InventoryLane
): boolean {
  return PROPERTY_LANE_STATUSES[lane].includes(status);
}

export function projectMatchesLane(
  status: string,
  lane: InventoryLane
): boolean {
  return PROJECT_LANE_STATUSES[lane].includes(status);
}

export function countByLane<T extends { status: string }>(
  items: T[],
  kind: "property" | "project"
): Record<InventoryLane, number> {
  const match = kind === "property" ? propertyMatchesLane : projectMatchesLane;
  return {
    posted: items.filter((i) => match(i.status, "posted")).length,
    draft: items.filter((i) => match(i.status, "draft")).length,
    review: items.filter((i) => match(i.status, "review")).length,
  };
}
