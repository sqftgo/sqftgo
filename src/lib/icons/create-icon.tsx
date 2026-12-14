"use client";

import type { ComponentType, SVGProps } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { cn } from "@/lib/cn";

export type AppIconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  size?: number | string;
  strokeWidth?: number;
};

/** Drop-in stand-in for Lucide’s `LucideIcon` type. */
export type LucideIcon = ComponentType<AppIconProps>;

const TAILWIND_SIZE: Record<string, number> = {
  "2.5": 10,
  "3": 12,
  "3.5": 14,
  "4": 16,
  "5": 20,
  "6": 24,
  "7": 28,
  "8": 32,
  "9": 36,
  "10": 40,
  "11": 44,
  "12": 48,
};

/** Read `w-*` / `h-*` from className so icons match Lucide-style Tailwind sizing. */
function sizeFromClassName(className?: string): number | undefined {
  if (!className) return undefined;
  const match = className.match(/(?:^|\s)(?:w|h)-(\d+(?:\.\d+)?)\b/);
  if (!match) return undefined;
  return TAILWIND_SIZE[match[1]] ?? Number.parseFloat(match[1]) * 4;
}

/**
 * Wrap a Hugeicons glyph so it can be used like a Lucide icon:
 * `<Search className="h-4 w-4" />`
 */
export function createIcon(
  icon: IconSvgElement,
  displayName: string
): LucideIcon {
  function Icon({
    className,
    size,
    strokeWidth,
    color,
    ...rest
  }: AppIconProps) {
    const fromClass = sizeFromClassName(className);
    const resolved =
      size !== undefined
        ? typeof size === "string"
          ? Number.parseInt(size, 10) || 24
          : size
        : fromClass ?? 24;

    // Omit undefined strokeWidth so each glyph keeps its designed strokes.
    return (
      <HugeiconsIcon
        icon={icon}
        size={resolved}
        {...(strokeWidth !== undefined ? { strokeWidth } : {})}
        color={typeof color === "string" ? color : "currentColor"}
        className={cn("shrink-0", className)}
        aria-hidden
      />
    );
  }

  Icon.displayName = displayName;
  return Icon;
}
