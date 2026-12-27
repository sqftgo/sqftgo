import { NextResponse, type NextRequest } from "next/server";
import { authenticateApiRequest, jsonError, jsonOk } from "@/lib/api/auth";
import { createServiceClient } from "@/lib/supabase/admin";
import { createRouteClient } from "@/lib/supabase/route";
import { hasServiceRoleKey, hasSupabaseEnv } from "@/lib/supabase/env";

type DeleteBody = {
  confirmation?: string;
};

export async function DELETE(request: NextRequest) {
  if (!hasSupabaseEnv()) {
    return jsonError("Supabase is not configured", 503);
  }
  if (!hasServiceRoleKey()) {
    return jsonError(
      "SUPABASE_SERVICE_ROLE_KEY is required to delete accounts.",
      503
    );
  }

  const { user, profile, error } = await authenticateApiRequest(request);
  if (error || !user || !profile) {
    return jsonError("Unauthorized", 401);
  }
  if (profile.status === "suspended") {
    return jsonError("Forbidden", 403);
  }
  if (profile.role === "admin") {
    return jsonError("Admin accounts cannot be self-deleted. Contact support.", 403);
  }

  let body: DeleteBody;
  try {
    body = (await request.json()) as DeleteBody;
  } catch {
    return jsonError("Invalid JSON body");
  }
  if (body.confirmation !== "DELETE") {
    return jsonError('Confirmation must be the word DELETE.', 400);
  }

  const admin = createServiceClient();
  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return jsonError(deleteError.message ?? "Unable to delete account", 500);
  }

  const { supabase, applyCookies } = createRouteClient(request);
  await supabase.auth.signOut({ scope: "global" });
  return applyCookies(jsonOk({ ok: true }));
}