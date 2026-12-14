"use client";

import React from "react";

type PageHeroProps = {
  /** Full-bleed background image inside the rounded stage. */
  backgroundSrc: string;
  backgroundAlt?: string;
  children: React.ReactNode;
  /** Optional trust/stat strip under the main content. */
  footer?: React.ReactNode;
  className?: string;
  minHeightClassName?: string;
};

/**
 * Homepage-style hero stage: rounded dark panel, full-bleed photo,
 * centered content stacked toward the bottom — matches HomeHero shell.
 */
export function PageHero({
  backgroundSrc,
  backgroundAlt = "",
  children,
  footer,
  className = "",
  minHeightClassName = "min-h-[480px] md:min-h-[540px]",
}: PageHeroProps) {
  return (
    <section
      className={`relative w-full pt-2 pb-12 text-charcoal overflow-x-hidden z-10 px-4 md:px-6 bg-[#faf8f5] ${className}`}
    >
      <div
        className={`max-w-7xl mx-auto w-full relative rounded-[36px] bg-[#0c1b33] ${minHeightClassName} flex items-end justify-center p-5 sm:p-8 pb-8 sm:pb-10 shadow-xl border border-white/5 overflow-visible`}
      >
        <div className="absolute inset-0 overflow-hidden rounded-[36px] select-none pointer-events-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={backgroundSrc}
            alt={backgroundAlt}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09152b]/55 via-[#09152b]/45 to-[#09152b]/80" />
        </div>

        <div className="w-full relative z-20 flex flex-col items-center gap-8 md:gap-10">
          {children}
          {footer ? (
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 w-full max-w-4xl">
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

type PageHeroStatProps = {
  value: React.ReactNode;
  label: string;
};

export function PageHeroStat({ value, label }: PageHeroStatProps) {
  return (
    <div className="flex flex-col items-center gap-1 min-w-[100px]">
      <span className="text-base sm:text-lg font-serif font-black text-white leading-none">
        {value}
      </span>
      <span className="text-[8px] font-bold text-white/50 uppercase tracking-widest leading-none">
        {label}
      </span>
    </div>
  );
}

export default PageHero;
