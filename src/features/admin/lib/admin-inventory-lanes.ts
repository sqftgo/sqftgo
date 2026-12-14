/** Admin inventory lanes on Properties / Projects. */
export type AdminInventoryLane = "active" | "review";

export const ADMIN_INVENTORY_LANES: Array<{
  id: AdminInventoryLane;
  label: string;
  description: string;
}> = [
  {
    id: "active",
    label: "Active",
    description: "Live, sold, or rented",
  },
  {
    id: "review",
    label: "For Review",
    description: "Pending approval or rejected",
  },
];

const PROPERTY_LANE_STATUSES: Record<AdminInventoryLane, string[]> = {
  active: ["Active", "Sold", "Rented"],
  review: ["Pending Review", "Rejected"],
};

const PROJECT_LANE_STATUSES: Record<AdminInventoryLane, string[]> = {
  active: ["Active", "Sold"],
  review: ["Pending Review", "Rejected"],
};

export function parseAdminInventoryLane(
  value: string | null | undefined,
  fallback: AdminInventoryLane = "active"
): AdminInventoryLane {
  if (value === "active" || value === "review") return value;
  if (value === "Pending Review" || value === "Rejected" || value === "For Review") {
    return "review";
  }
  if (value === "Active" || value === "Sold" || value === "Rented") return "active";
  return fallback;
}

export function adminPropertyMatchesLane(
  status: string,
  lane: AdminInventoryLane
): boolean {
  return PROPERTY_LANE_STATUSES[lane].includes(status);
}

export function adminProjectMatchesLane(
  status: string,
  lane: AdminInventoryLane
): boolean {
  return PROJECT_LANE_STATUSES[lane].includes(status);
}

export function countAdminByLane<T extends { status: string }>(
  items: T[],
  kind: "property" | "project"
): Record<AdminInventoryLane, number> {
  const match =
    kind === "property" ? adminPropertyMatchesLane : adminProjectMatchesLane;
  return {
    active: items.filter((i) => match(i.status, "active")).length,
    review: items.filter((i) => match(i.status, "review")).length,
  };
}
