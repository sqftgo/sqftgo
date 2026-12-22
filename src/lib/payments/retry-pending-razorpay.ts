import { listingPlanApi } from "@/services/listing-plans";
import { servicePlatformService } from "@/services/service-platform";
import { subscriptionService } from "@/services/subscription";
import {
  clearPendingRazorpayCheckout,
  readPendingRazorpayCheckout,
} from "@/lib/payments/pending-razorpay-checkout";

export type RetryPendingRazorpayResult =
  | { status: "none" }
  | { status: "fulfilled"; kind: string; alreadyProcessed: boolean }
  | { status: "failed"; kind: string };

/** Idempotent server verify for a checkout saved after Razorpay success. */
export async function retryPendingRazorpayCheckout(): Promise<RetryPendingRazorpayResult> {
  const pending = readPendingRazorpayCheckout();
  if (!pending) return { status: "none" };

  const body = {
    razorpayOrderId: pending.razorpayOrderId,
    razorpayPaymentId: pending.razorpayPaymentId,
    razorpaySignature: pending.razorpaySignature,
  };

  try {
    let alreadyProcessed = false;
    switch (pending.kind) {
      case "listing": {
        const res = await listingPlanApi.verifyPayment(body);
        alreadyProcessed = Boolean(res.alreadyProcessed);
        break;
      }
      case "subscription": {
        const res = await subscriptionService.verifyPayment(body);
        alreadyProcessed = res.alreadyProcessed;
        break;
      }
      case "website_promo": {
        const res = await servicePlatformService.verifyWebsitePromotionPayment(body);
        alreadyProcessed = res.alreadyProcessed;
        break;
      }
      default:
        clearPendingRazorpayCheckout();
        return { status: "failed", kind: String(pending.kind) };
    }
    clearPendingRazorpayCheckout();
    return { status: "fulfilled", kind: pending.kind, alreadyProcessed };
  } catch {
    return { status: "failed", kind: pending.kind };
  }
}