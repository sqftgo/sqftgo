"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface DashboardPageHeaderProps {
  title: string;
  description?: string;
  /** Small uppercase label above the title (e.g. "Inventory"). */
  eyebrow?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function DashboardPageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: DashboardPageHeaderProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-sand/40 px-5 py-6 shadow-[0_18px_40px_-28px_rgba(28,36,64,0.4)] sm:px-8 sm:py-7",
        className
      )}
    >
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 max-w-2xl text-left">
          {eyebrow ? (
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-terracotta">
              {eyebrow}
            </p>
          ) : null}
          <h1
            className={cn(
              "font-serif text-2xl font-black tracking-tight text-indigo text-balance sm:text-3xl",
              eyebrow && "mt-2"
            )}
          >
            {title}
          </h1>
          {description ? (
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </section>
  );
}

export default DashboardPageHeader;
