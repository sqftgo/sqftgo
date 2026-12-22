"use client";

import React from "react";
import { Phone } from "@/lib/icons/lucide";
import { nationalDigits, validateMobile } from "@/lib/auth/phone";

/** SqftGo mobile auth is India-only. */
export const DEFAULT_COUNTRY_CODE = "91";

type MobilePhoneFieldProps = {
  mobileNumber: string;
  onMobileChange: (national: string) => void;
  disabled?: boolean;
  id?: string;
  label?: string;
  className?: string;
  /** @deprecated Ignored — India (+91) only. Kept for call-site compatibility. */
  countryCode?: string;
  /** @deprecated Ignored — India (+91) only. Kept for call-site compatibility. */
  onCountryChange?: (code: string) => void;
};

export function MobilePhoneField({
  mobileNumber,
  onMobileChange,
  disabled,
  id = "mobile-number",
  label = "Mobile Number",
  className = "",
}: MobilePhoneFieldProps) {
  const national = nationalDigits(DEFAULT_COUNTRY_CODE, mobileNumber);
  const maxLen = 10;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[11px] font-bold tracking-wide text-charcoal/55">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3.5 z-10 flex -translate-y-1/2 items-center gap-2 text-sm font-bold text-charcoal/55">
          <Phone className="h-4 w-4 text-charcoal/35" aria-hidden />
          <span aria-hidden>+91</span>
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          required
          disabled={disabled}
          value={national}
          maxLength={maxLen}
          aria-describedby={`${id}-country`}
          onChange={(e) =>
            onMobileChange(e.target.value.replace(/\D/g, "").slice(0, maxLen))
          }
          placeholder="10-digit mobile"
          className="w-full rounded-xl border border-sand/80 bg-white/80 py-3.5 pr-4 pl-[5.25rem] text-sm font-semibold text-charcoal placeholder:text-charcoal/35 shadow-[var(--shadow-card-inset)] transition-[border-color,box-shadow,background-color] duration-200 focus:border-indigo/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo/15 disabled:opacity-50"
        />
        <span id={`${id}-country`} className="sr-only">
          India country code +91
        </span>
      </div>
    </div>
  );
}

export function mobileFieldError(
  countryCode: string = DEFAULT_COUNTRY_CODE,
  mobileNumber: string = ""
): string | null {
  // Always validate as India — ignore non-91 codes from older callers.
  void countryCode;
  return validateMobile(
    DEFAULT_COUNTRY_CODE,
    nationalDigits(DEFAULT_COUNTRY_CODE, mobileNumber)
  );
}
