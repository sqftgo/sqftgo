import React from "react";
import { cn } from "@/lib/cn";

/** Shared horizontal gutter for dashboard shell header + main content. */
export const DASHBOARD_GUTTER_X = "px-4 sm:px-6 lg:px-8";

export interface DashboardPageProps {
  children: React.ReactNode;
  className?: string;
  /** Max content width. Default `7xl` keeps every dealer/admin page aligned. */
  maxWidth?: "full" | "7xl" | "6xl" | "5xl" | "4xl" | "3xl" | "2xl";
}

const MAX_WIDTH: Record<NonNullable<DashboardPageProps["maxWidth"]>, string> = {
  full: "max-w-none",
  "7xl": "max-w-7xl",
  "6xl": "max-w-6xl",
  "5xl": "max-w-5xl",
  "4xl": "max-w-4xl",
  "3xl": "max-w-3xl",
  "2xl": "max-w-2xl",
};

/**
 * Standard page frame inside DashboardShell.
 * Use on every dashboard page so left/right alignment matches the shell header.
 */
export function DashboardPage({
  children,
  className,
  maxWidth = "7xl",
}: DashboardPageProps) {
  return (
    <div className={cn("mx-auto w-full", MAX_WIDTH[maxWidth], className)}>
      {children}
    </div>
  );
}

export default DashboardPage;
