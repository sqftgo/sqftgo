import {
  createBrowserClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";
import {
  SESSION_ONLY_COOKIE,
  SESSION_ONLY_COOKIE_OPTIONS,
  isSessionOnly,
  withSessionLifetime,
} from "./session-persistence";

function readCookies() {
  if (typeof document === "undefined") return [];
  return parseCookieHeader(document.cookie).map(({ name, value }) => ({
    name,
    value: value ?? "",
  }));
}

/** Remember the "Keep me signed in" choice ahead of an OAuth redirect. */
export function setKeepSignedIn(keep: boolean) {
  document.cookie = serializeCookieHeader(SESSION_ONLY_COOKIE, keep ? "" : "1", {
    ...SESSION_ONLY_COOKIE_OPTIONS,
    ...(keep ? { maxAge: 0 } : {}),
  });
}

export function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient<Database>(url, anonKey, {
    cookies: {
      getAll: readCookies,
      setAll(cookiesToSet) {
        if (typeof document === "undefined") return;
        // Background token refreshes must not turn a session-only sign-in
        // back into a persistent one.
        const sessionOnly = isSessionOnly(readCookies());
        cookiesToSet.forEach(({ name, value, options }) => {
          document.cookie = serializeCookieHeader(
            name,
            value,
            withSessionLifetime(options, sessionOnly)
          );
        });
      },
    },
  });
}
