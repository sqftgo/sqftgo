import { type NextRequest } from "next/server";
import { authenticateApiRequest, jsonError, jsonOk } from "@/lib/api/auth";
import { BUYER_CONTACT_CREDIT_PACK } from "@/features/billing/plans";
import { getOrCreateWallet } from "@/lib/billing/buyer-contact-credits";
import { enforceRateLimit } from "@/lib/auth/rate-limit";
import { createRazorpayOrder } from "@/lib/razorpay/client";
import {
  getRazorpayKeyIdPublic,
  isRazorpayConfigured,
} from "@/lib/razorpay/config";
import { createServiceClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, hasSupabaseEnv } from "@/lib/supabase/env";

export async function POST(request: NextRequest) {
  if (!hasSupabaseEnv()) return jsonError("Supabase is not configured", 503);

  const limited = await enforceRateLimit(
    request,
    "payments:buyer-contact-credits-order",
    8,
    60_000,
    "Too many payment attempts. Try again shortly."
  );
  if (limited) return limited;

  if (!hasServiceRoleKey()) {
    return jsonError("Billing requires SUPABASE_SERVICE_ROLE_KEY", 503);
  }
  if (!isRazorpayConfigured()) {
    return jsonError(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
      503
    );
  }

  const { user, profile, error } = await authenticateApiRequest(request);
  if (error || !user || !profile) return jsonError("Unauthorized", 401);
  if (profile.status === "suspended") return jsonError("Forbidden", 403);

  const admin = createServiceClient();

  try {
    await getOrCreateWallet(admin, user.id);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Unable to prepare contact wallet",
      500
    );
  }

  const pack = BUYER_CONTACT_CREDIT_PACK;
  const receipt = `bcc_${user.id.slice(0, 8)}_${Date.now().toString(36)}`;

  let order;
  try {
    order = await createRazorpayOrder({
      amountPaise: pack.amountPaise,
      currency: pack.currency,
      receipt,
      notes: {
        user_id: user.id,
        purpose: "buyer_contact_credits",
        credits: String(pack.credits),
        pack_id: pack.id,
      },
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Failed to create Razorpay order",
      502
    );
  }

  const { data: payment, error: insertErr } = await admin
    .from("buyer_contact_orders")
    .insert({
      user_id: user.id,
      credits_granted: pack.credits,
      amount_paise: pack.amountPaise,
      currency: pack.currency,
      status: "created",
      provider: "razorpay",
      razorpay_order_id: order.id,
      receipt,
      notes: {
        pack_id: pack.id,
        pack_name: pack.name,
        credits: pack.credits,
      },
    })
    .select("id")
    .maybeSingle();

  if (insertErr || !payment) {
    return jsonError(insertErr?.message ?? "Failed to record payment", 500);
  }

  return jsonOk({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: getRazorpayKeyIdPublic(),
    paymentRecordId: payment.id,
    pack: {
      id: pack.id,
      name: pack.name,
      credits: pack.credits,
      amountPaise: pack.amountPaise,
    },
  });
}
