import { type NextRequest } from "next/server";
import { authenticateApiRequest, jsonError, jsonOk } from "@/lib/api/auth";
import { clampPageParams } from "@/lib/api/client";
import { mapAdminUser } from "@/lib/mappers/admin-user";
import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hasServiceRoleKey, hasSupabaseEnv } from "@/lib/supabase/env";
import type { BuyerContactWalletRow, ProfileRow } from "@/types/database";

export async function GET(request: NextRequest) {
  if (!hasSupabaseEnv()) {
    return jsonError("Supabase is not configured", 503);
  }

  const { user, profile, error } = await authenticateApiRequest(request);
  if (error || !user || !profile) {
    return jsonError("Unauthorized", 401);
  }
  if (profile.role !== "admin" || profile.status === "suspended") {
    return jsonError("Forbidden", 403);
  }

  const { limit, offset } = clampPageParams(
    request.nextUrl.searchParams.get("limit"),
    request.nextUrl.searchParams.get("offset"),
    { limit: 100, maxLimit: 200 }
  );

  const supabase = hasServiceRoleKey()
    ? createServiceClient()
    : await createClient();

  const { data, error: listError, count } = await supabase
    .from("profiles")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (listError) return jsonError(listError.message, 500);

  const profiles = (data ?? []) as ProfileRow[];
  const ids = profiles.map((p) => p.id);
  const walletByUser = new Map<string, BuyerContactWalletRow>();

  if (ids.length > 0 && hasServiceRoleKey()) {
    const { data: wallets } = await createServiceClient()
      .from("buyer_contact_wallets")
      .select("*")
      .in("user_id", ids);
    for (const row of (wallets ?? []) as BuyerContactWalletRow[]) {
      walletByUser.set(row.user_id, row);
    }
  }

  return jsonOk({
    items: profiles.map((row) => mapAdminUser(row, walletByUser.get(row.id))),
    total: count ?? 0,
    limit,
    offset,
  });
}
