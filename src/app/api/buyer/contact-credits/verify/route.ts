import { type NextRequest } from "next/server";
import { authenticateApiRequest, jsonError, jsonOk } from "@/lib/api/auth";
import { fulfillBuyerContactOrder } from "@/lib/billing/buyer-contact-credits";
import { fetchRazorpayPayment } from "@/lib/razorpay/client";
import { getRazorpayConfig } from "@/lib/razorpay/config";
import { verifyPaymentSignature } from "@/lib/razorpay/verify";
import { createServiceClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, hasSupabaseEnv } from "@/lib/supabase/env";
import {
  buyerContactZodError,
  verifyBuyerContactPaymentSchema,
} from "@/lib/validation/buyer-contact-credits";
import type { BuyerContactOrderRow } from "@/types/database";

export async function POST(request: NextRequest) {
  if (!hasSupabaseEnv()) return jsonError("Supabase is not configured", 503);
  if (!hasServiceRoleKey()) {
    return jsonError("Billing requires SUPABASE_SERVICE_ROLE_KEY", 503);
  }

  const config = getRazorpayConfig();
  if (!config) return jsonError("Razorpay is not configured", 503);

  const { user, profile, error } = await authenticateApiRequest(request);
  if (error || !user || !profile) return jsonError("Unauthorized", 401);
  if (profile.status === "suspended") return jsonError("Forbidden", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON");
  }

  const parsed = verifyBuyerContactPaymentSchema.safeParse(body);
  if (!parsed.success) return jsonError(buyerContactZodError(parsed.error));

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

  const valid = verifyPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
    keySecret: config.keySecret,
  });
  if (!valid) return jsonError("Invalid payment signature", 400);

  const captured = await fetchRazorpayPayment(razorpayPaymentId);
  if (!captured || captured.order_id !== razorpayOrderId) {
    return jsonError("Payment could not be confirmed", 400);
  }
  if (captured.status !== "captured" && captured.status !== "authorized") {
    return jsonError("Payment is not captured yet", 400);
  }

  const admin = createServiceClient();
  const { data: orderRow, error: orderErr } = await admin
    .from("buyer_contact_orders")
    .select("*")
    .eq("razorpay_order_id", razorpayOrderId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (orderErr) return jsonError(orderErr.message, 500);
  if (!orderRow) return jsonError("Order not found", 404);

  const order = orderRow as BuyerContactOrderRow;
  if (captured.amount !== order.amount_paise) {
    return jsonError("Payment amount does not match the order", 400);
  }

  await admin
    .from("buyer_contact_orders")
    .update({ razorpay_signature: razorpaySignature })
    .eq("id", order.id);

  try {
    const fulfilled = await fulfillBuyerContactOrder(admin, {
      orderId: order.id,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });
    return jsonOk({
      alreadyProcessed: fulfilled.alreadyProcessed,
      credits: fulfilled.summary,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Unable to grant contact credits",
      500
    );
  }
}
