"use client";

import { cn } from "@/lib/cn";
import {
  INVENTORY_LANES,
  type InventoryLane,
} from "@/features/dealer/lib/inventory-lanes";

type InventoryLaneTabsProps = {
  value: InventoryLane;
  counts: Record<InventoryLane, number>;
  onChange: (lane: InventoryLane) => void;
  className?: string;
};

export function InventoryLaneTabs({
  value,
  counts,
  onChange,
  className,
}: InventoryLaneTabsProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-3 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-[0_12px_28px_-24px_rgba(28,36,64,0.55)]",
        className
      )}
      role="tablist"
      aria-label="Inventory status"
    >
      {INVENTORY_LANES.map((lane) => {
        const active = value === lane.id;
        return (
          <button
            key={lane.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(lane.id)}
            className={cn(
              "relative rounded-[1.1rem] px-3 py-3 text-left transition-colors active:scale-[0.99]",
              active
                ? "bg-indigo text-white shadow-md shadow-indigo/20"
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
                  active ? "bg-white/15 text-white" : "bg-indigo/5 text-indigo"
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
