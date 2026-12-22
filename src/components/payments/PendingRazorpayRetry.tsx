"use client";

import { useEffect } from "react";
import { useAuthContext } from "@/providers/AuthProvider";
import { retryPendingRazorpayCheckout } from "@/lib/payments/retry-pending-razorpay";

/** On login / return to site, finish verify if Razorpay succeeded but the tab closed early. */
export function PendingRazorpayRetry() {
  const { sessionReady, isLoggedIn } = useAuthContext();

  useEffect(() => {
    if (!sessionReady || !isLoggedIn) return;
    void retryPendingRazorpayCheckout();
  }, [sessionReady, isLoggedIn]);

  useEffect(() => {
    if (!sessionReady || !isLoggedIn || typeof document === "undefined") return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void retryPendingRazorpayCheckout();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [sessionReady, isLoggedIn]);

  return null;
}