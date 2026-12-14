import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { BUYER_CONTACT_CREDIT_PACK } from "@/features/billing/plans";
import type {
  BuyerContactOrderRow,
  BuyerContactWalletRow,
  Database,
  Json,
} from "@/types/database";

export type BuyerContactCreditsSummary = {
  freeLimit: number;
  bonusCredits: number;
  usedCredits: number;
  remaining: number;
};

export type ConsumeCreditResult =
  | ({ ok: true } & BuyerContactCreditsSummary)
  | ({ ok: false; code: "CONTACT_CREDITS_EXHAUSTED" } & Partial<BuyerContactCreditsSummary>);

type ServiceClient = SupabaseClient<Database>;

function asSummary(wallet: BuyerContactWalletRow): BuyerContactCreditsSummary {
  return {
    freeLimit: wallet.free_limit,
    bonusCredits: wallet.bonus_credits,
    usedCredits: wallet.used_credits,
    remaining: Math.max(
      0,
      wallet.free_limit + wallet.bonus_credits - wallet.used_credits
    ),
  };
}

function parseRpcSummary(raw: Json | null): BuyerContactCreditsSummary | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const freeLimit = Number(obj.freeLimit);
  const bonusCredits = Number(obj.bonusCredits);
  const usedCredits = Number(obj.usedCredits);
  const remaining = Number(obj.remaining);
  if (
    ![freeLimit, bonusCredits, usedCredits, remaining].every((n) =>
      Number.isFinite(n)
    )
  ) {
    return null;
  }
  return {
    freeLimit,
    bonusCredits,
    usedCredits,
    remaining: Math.max(0, remaining),
  };
}

export function remainingFromWallet(wallet: BuyerContactWalletRow): number {
  return Math.max(
    0,
    wallet.free_limit + wallet.bonus_credits - wallet.used_credits
  );
}

export async function getOrCreateWallet(
  supabase: ServiceClient,
  userId: string
): Promise<BuyerContactWalletRow> {
  const { data: existing, error: readError } = await supabase
    .from("buyer_contact_wallets")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (readError) throw new Error(readError.message);
  if (existing) return existing as BuyerContactWalletRow;

  const { data: created, error: rpcError } = await supabase.rpc(
    "ensure_buyer_contact_wallet",
    { p_user_id: userId }
  );

  if (rpcError) throw new Error(rpcError.message);
  if (created) return created as BuyerContactWalletRow;

  const { data: inserted, error: insertError } = await supabase
    .from("buyer_contact_wallets")
    .insert({
      user_id: userId,
      free_limit: BUYER_CONTACT_CREDIT_PACK.freeLimit,
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    throw new Error(insertError?.message ?? "Unable to create contact wallet");
  }
  return inserted as BuyerContactWalletRow;
}

export async function getCreditsSummary(
  supabase: ServiceClient,
  userId: string
): Promise<BuyerContactCreditsSummary> {
  const wallet = await getOrCreateWallet(supabase, userId);
  return asSummary(wallet);
}

export async function consumeCredit(
  supabase: ServiceClient,
  userId: string
): Promise<ConsumeCreditResult> {
  const { data, error } = await supabase.rpc("consume_buyer_contact_credit", {
    p_user_id: userId,
  });

  if (error) throw new Error(error.message);

  const summary = parseRpcSummary(data);
  const ok =
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    (data as Record<string, unknown>).ok === true;

  if (ok && summary) {
    return { ok: true, ...summary };
  }

  return {
    ok: false,
    code: "CONTACT_CREDITS_EXHAUSTED",
    remaining: 0,
    ...(summary ?? {}),
  };
}

export async function refundCredit(
  supabase: ServiceClient,
  userId: string
): Promise<void> {
  await supabase.rpc("refund_buyer_contact_credit", { p_user_id: userId });
}

export async function grantBonus(
  supabase: ServiceClient,
  userId: string,
  credits: number
): Promise<BuyerContactCreditsSummary> {
  const { data, error } = await supabase.rpc("grant_buyer_contact_credits", {
    p_user_id: userId,
    p_credits: credits,
  });

  if (error) throw new Error(error.message);
  const summary = parseRpcSummary(data);
  if (!summary) throw new Error("Unable to grant contact credits");
  return summary;
}

export async function resetContactUsage(
  supabase: ServiceClient,
  userId: string
): Promise<BuyerContactCreditsSummary> {
  await getOrCreateWallet(supabase, userId);
  const { data, error } = await supabase
    .from("buyer_contact_wallets")
    .update({ used_credits: 0 })
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Unable to reset contact usage");
  }
  return asSummary(data as BuyerContactWalletRow);
}

export async function fulfillBuyerContactOrder(
  supabase: ServiceClient,
  input: {
    orderId: string;
    paymentId: string;
    signature?: string | null;
  }
): Promise<{ alreadyProcessed: boolean; summary: BuyerContactCreditsSummary }> {
  const { data: orderRow, error } = await supabase
    .from("buyer_contact_orders")
    .select("*")
    .eq("id", input.orderId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!orderRow) throw new Error("Order not found");

  const order = orderRow as BuyerContactOrderRow;
  if (order.status === "paid") {
    const summary = await getCreditsSummary(supabase, order.user_id);
    return { alreadyProcessed: true, summary };
  }

  const { data: updated, error: payErr } = await supabase
    .from("buyer_contact_orders")
    .update({
      status: "paid",
      razorpay_payment_id: input.paymentId,
      razorpay_signature: input.signature ?? order.razorpay_signature,
      paid_at: new Date().toISOString(),
    })
    .eq("id", order.id)
    .eq("status", "created")
    .select("id")
    .maybeSingle();

  if (payErr) throw new Error(payErr.message);

  if (!updated) {
    const summary = await getCreditsSummary(supabase, order.user_id);
    return { alreadyProcessed: true, summary };
  }

  const summary = await grantBonus(
    supabase,
    order.user_id,
    order.credits_granted
  );
  return { alreadyProcessed: false, summary };
}

export async function fulfillBuyerContactOrderByRazorpayOrder(
  supabase: ServiceClient,
  razorpayOrderId: string,
  paymentId: string
): Promise<boolean> {
  const { data: orderRow } = await supabase
    .from("buyer_contact_orders")
    .select("*")
    .eq("razorpay_order_id", razorpayOrderId)
    .maybeSingle();

  if (!orderRow) return false;

  const order = orderRow as BuyerContactOrderRow;
  await fulfillBuyerContactOrder(supabase, {
    orderId: order.id,
    paymentId,
  });
  return true;
}
