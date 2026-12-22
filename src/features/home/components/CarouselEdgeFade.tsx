"use client";

import type { ReactNode } from "react";

type CarouselEdgeFadeProps = {
  children: ReactNode;
  /** CSS color matching the section background so the mask blends cleanly. */
  fadeColor?: string;
  className?: string;
};

/**
 * Right-edge fade only — cards flush cleanly into the left edge of the rail.
 */
export function CarouselEdgeFade({
  children,
  fadeColor = "var(--brand-cream)",
  className = "",
}: CarouselEdgeFadeProps) {
  return (
    <div className={`relative ${className}`}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-16 md:w-20"
        style={{
          background: `linear-gradient(to left, ${fadeColor} 0%, color-mix(in srgb, ${fadeColor} 70%, transparent) 40%, transparent 100%)`,
        }}
      />
      {children}
    </div>
  );
}
