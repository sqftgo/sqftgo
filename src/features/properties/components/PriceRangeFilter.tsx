"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

type PriceRangeFilterProps = {
  minPrice: string;
  maxPrice: string;
  rangeMin: number;
  rangeMax: number;
  /** Increment between values — rent uses 500; buy/sell uses a larger step. */
  step?: number;
  onChange: (min: string, max: string) => void;
  label?: string;
};

function formatCompactInr(n: number): string {
  if (n >= 10000000) {
    const c = n / 10000000;
    return `₹${c % 1 === 0 ? c.toFixed(0) : c.toFixed(1)} Cr`;
  }
  if (n >= 100000) {
    const l = n / 100000;
    return `₹${l % 1 === 0 ? l.toFixed(0) : l.toFixed(1)} L`;
  }
  return `₹${n.toLocaleString("en-IN")}`;
}

function parseInput(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function snap(n: number, floor: number, ceil: number, step: number) {
  const s = Math.max(1, step);
  const snapped = Math.round(n / s) * s;
  return clamp(snapped, floor, ceil);
}

/** Amazon-style dual handle + min/max inputs with Go. */
export function PriceRangeFilter({
  minPrice,
  maxPrice,
  rangeMin,
  rangeMax,
  step = 500,
  onChange,
  label = "Price",
}: PriceRangeFilterProps) {
  const floor = Math.min(rangeMin, rangeMax);
  const ceil = Math.max(rangeMin, rangeMax, floor + step);
  const span = ceil - floor;

  const appliedMin = minPrice ? clamp(Number(minPrice) || floor, floor, ceil) : floor;
  const appliedMax = maxPrice ? clamp(Number(maxPrice) || ceil, floor, ceil) : ceil;

  const [low, setLow] = useState(Math.min(appliedMin, appliedMax));
  const [high, setHigh] = useState(Math.max(appliedMin, appliedMax));
  const [draftMin, setDraftMin] = useState(minPrice);
  const [draftMax, setDraftMax] = useState(maxPrice);
  const [dragging, setDragging] = useState<"low" | "high" | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const lowRef = useRef(low);
  const highRef = useRef(high);
  lowRef.current = low;
  highRef.current = high;

  useEffect(() => {
    setLow(Math.min(appliedMin, appliedMax));
    setHigh(Math.max(appliedMin, appliedMax));
    setDraftMin(minPrice);
    setDraftMax(maxPrice);
  }, [appliedMin, appliedMax, minPrice, maxPrice]);

  const pct = useCallback(
    (value: number) => ((value - floor) / span) * 100,
    [floor, span]
  );

  const valueFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return floor;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return floor;
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      return snap(floor + ratio * span, floor, ceil, step);
    },
    [ceil, floor, span, step]
  );

  const commit = useCallback(
    (nextLow: number, nextHigh: number) => {
      const a = Math.min(nextLow, nextHigh);
      const b = Math.max(nextLow, nextHigh);
      setLow(a);
      setHigh(b);
      setDraftMin(a <= floor ? "" : String(a));
      setDraftMax(b >= ceil ? "" : String(b));
      onChange(a <= floor ? "" : String(a), b >= ceil ? "" : String(b));
    },
    [ceil, floor, onChange]
  );

  useEffect(() => {
    if (!dragging) return;

    const onMove = (clientX: number) => {
      const v = valueFromClientX(clientX);
      if (dragging === "low") {
        const next = Math.min(v, highRef.current);
        setLow(next);
        setDraftMin(next <= floor ? "" : String(next));
      } else {
        const next = Math.max(v, lowRef.current);
        setHigh(next);
        setDraftMax(next >= ceil ? "" : String(next));
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      e.preventDefault();
      onMove(e.clientX);
    };

    const onPointerUp = () => {
      commit(lowRef.current, highRef.current);
      setDragging(null);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [ceil, commit, dragging, floor, valueFromClientX]);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const v = valueFromClientX(e.clientX);
    const distLow = Math.abs(v - lowRef.current);
    const distHigh = Math.abs(v - highRef.current);
    const which = distLow <= distHigh ? "low" : "high";
    if (which === "low") {
      const next = Math.min(v, highRef.current);
      setLow(next);
      setDraftMin(next <= floor ? "" : String(next));
    } else {
      const next = Math.max(v, lowRef.current);
      setHigh(next);
      setDraftMax(next >= ceil ? "" : String(next));
    }
    setDragging(which);
  };

  const handleGo = () => {
    const parsedMin = parseInput(draftMin);
    const parsedMax = parseInput(draftMax);
    commit(parsedMin ?? floor, parsedMax ?? ceil);
  };

  const lowPct = pct(low);
  const highPct = pct(high);

  return (
    <div className="flex flex-col gap-3">
      <span className="text-xs font-bold text-indigo uppercase tracking-wide">{label}</span>

      <div className="px-1.5">
        <div
          ref={trackRef}
          role="group"
          aria-label="Price range"
          onPointerDown={handleTrackPointerDown}
          className="relative h-7 flex items-center cursor-pointer touch-none select-none"
        >
          {/* Full track */}
          <div className="absolute inset-x-0 h-1.5 rounded-full bg-sand" />
          {/* Active range */}
          <div
            className="absolute h-1.5 rounded-full bg-terracotta pointer-events-none"
            style={{
              left: `${lowPct}%`,
              width: `${Math.max(0, highPct - lowPct)}%`,
            }}
          />
          {/* Min handle */}
          <button
            type="button"
            aria-label="Minimum price"
            aria-valuemin={floor}
            aria-valuemax={high}
            aria-valuenow={low}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              setDragging("low");
            }}
            className="absolute top-1/2 z-20 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-terracotta bg-white shadow-md cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo/40"
            style={{ left: `${lowPct}%` }}
          />
          {/* Max handle */}
          <button
            type="button"
            aria-label="Maximum price"
            aria-valuemin={low}
            aria-valuemax={ceil}
            aria-valuenow={high}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              setDragging("high");
            }}
            className="absolute top-1/2 z-20 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-terracotta bg-white shadow-md cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo/40"
            style={{ left: `${highPct}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] font-semibold text-charcoal/50 px-0.5">
        <span>{formatCompactInr(low)}</span>
        <span>{formatCompactInr(high)}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-charcoal/40">
            ₹
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={draftMin}
            onChange={(e) => setDraftMin(e.target.value.replace(/[^\d]/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleGo();
            }}
            placeholder="Min"
            className="w-full bg-white border border-sand rounded-lg pl-6 pr-2 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-terracotta"
            aria-label="Minimum price input"
          />
        </div>
        <span className="text-charcoal/30 text-xs font-bold shrink-0">–</span>
        <div className="relative flex-1 min-w-0">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-charcoal/40">
            ₹
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={draftMax}
            onChange={(e) => setDraftMax(e.target.value.replace(/[^\d]/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleGo();
            }}
            placeholder="Max"
            className="w-full bg-white border border-sand rounded-lg pl-6 pr-2 py-2 text-xs font-semibold text-charcoal focus:outline-none focus:border-terracotta"
            aria-label="Maximum price input"
          />
        </div>
        <button
          type="button"
          onClick={handleGo}
          className="shrink-0 px-3 py-2 rounded-lg bg-indigo text-white text-[11px] font-bold hover:bg-indigo-hover transition-colors cursor-pointer"
        >
          Go
        </button>
      </div>
    </div>
  );
}

export default PriceRangeFilter;
