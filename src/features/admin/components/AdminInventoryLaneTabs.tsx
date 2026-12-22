"use client";

import { cn } from "@/lib/cn";
import {
  ADMIN_INVENTORY_LANES,
  type AdminInventoryLane,
} from "@/features/admin/lib/admin-inventory-lanes";

type AdminInventoryLaneTabsProps = {
  value: AdminInventoryLane;
  counts: Record<AdminInventoryLane, number>;
  onChange: (lane: AdminInventoryLane) => void;
  className?: string;
};

export function AdminInventoryLaneTabs({
  value,
  counts,
  onChange,
  className,
}: AdminInventoryLaneTabsProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm",
        className
      )}
      role="tablist"
      aria-label="Inventory category"
    >
      {ADMIN_INVENTORY_LANES.map((lane) => {
        const active = value === lane.id;
        return (
          <button
            key={lane.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(lane.id)}
            className={cn(
              "rounded-[1.1rem] px-3 py-3 text-left transition-colors active:scale-[0.99]",
              active
                ? "bg-terracotta text-white shadow-md shadow-terracotta/20"
                : "text-charcoal/60 hover:bg-cream/80 hover:text-charcoal"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider">
                {lane.label}
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums",
                  active ? "bg-white/15 text-white" : "bg-terracotta/10 text-terracotta"
                )}
              >
                {counts[lane.id]}
              </span>
            </div>
            <p
              className={cn(
                "mt-1 text-[10px] font-semibold leading-snug",
                active ? "text-white/70" : "text-charcoal/40"
              )}
            >
              {lane.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}

export default AdminInventoryLaneTabs;
