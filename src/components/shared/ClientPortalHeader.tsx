"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface ClientPortalHeaderProps {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

/** Shared account-area page chrome — matches /profile header. */
export function ClientPortalHeader({
  eyebrow = "Your account",
  title,
  description,
  actions,
  className,
}: ClientPortalHeaderProps) {
  return (
    <div
      className={cn(
        "mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4",
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-[0.14em] text-charcoal/40">
          {eyebrow}
        </p>
        <h1 className="text-2xl md:text-3xl font-serif font-black text-charcoal mt-1">
          {title}
        </h1>
        {description ? (
          <div className="text-sm text-charcoal/55 font-medium mt-1 max-w-xl">
            {description}
          </div>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}

export default ClientPortalHeader;
