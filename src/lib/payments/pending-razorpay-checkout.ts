/** Persist Razorpay success payload if verify fails or user leaves before verify completes. */

export type PendingRazorpayKind = "listing" | "subscription" | "website_promo";

export type PendingRazorpayCheckout = {
  kind: PendingRazorpayKind;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  savedAt: string;
};

const STORAGE_KEY = "sqftgo.pending_razorpay_checkout_v1";

export function savePendingRazorpayCheckout(entry: Omit<PendingRazorpayCheckout, "savedAt">) {
  if (typeof window === "undefined") return;
  const payload: PendingRazorpayCheckout = { ...entry, savedAt: new Date().toISOString() };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota / private mode
  }
}

export function clearPendingRazorpayCheckout() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function readPendingRazorpayCheckout(): PendingRazorpayCheckout | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingRazorpayCheckout;
    if (
      !parsed?.kind ||
      !parsed.razorpayOrderId ||
      !parsed.razorpayPaymentId ||
      !parsed.razorpaySignature
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function pendingFromRazorpayHandler(
  kind: PendingRazorpayKind,
  response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  },
): Omit<PendingRazorpayCheckout, "savedAt"> {
  return {
    kind,
    razorpayOrderId: response.razorpay_order_id,
    razorpayPaymentId: response.razorpay_payment_id,
    razorpaySignature: response.razorpay_signature,
  };
}