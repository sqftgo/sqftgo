"use client";

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { cn } from "@/lib/cn";

type HugeIconProps = {
  icon: IconSvgElement;
  size?: number;
  /** When set, overrides the glyph’s designed stroke. Prefer omitting for accuracy. */
  strokeWidth?: number;
  className?: string;
};

/** Thin wrapper so Hugeicons match Lucide-style `className` sizing in Tailwind UIs. */
export function HugeIcon({
  icon,
  size = 16,
  strokeWidth,
  className,
}: HugeIconProps) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      {...(strokeWidth !== undefined ? { strokeWidth } : {})}
      color="currentColor"
      className={cn("shrink-0", className)}
      aria-hidden
    />
  );
}
