import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";
import { isSessionOnly, withSessionLifetime } from "./session-persistence";

export async function createClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = getSupabaseEnv();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet, _headers) {
        try {
          const sessionOnly = isSessionOnly(cookieStore.getAll());
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, withSessionLifetime(options, sessionOnly))
          );
        } catch {
          // Called from a Server Component — proxy refreshes sessions
          // and writes the matching cache headers on that response.
        }
      },
    },
  });
}
