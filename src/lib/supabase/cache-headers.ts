import type { NextResponse } from "next/server";

/** Headers Supabase SSR sends with auth cookies so CDNs cannot reuse the response. */
export const SUPABASE_AUTH_CACHE_HEADERS = [
  "cache-control",
  "expires",
  "pragma",
] as const;

export function applySupabaseCacheHeaders(
  response: NextResponse,
  headers?: Record<string, string> | null
) {
  if (!headers) return response;
  for (const [key, value] of Object.entries(headers)) {
    if (value) response.headers.set(key, value);
  }
  return response;
}

/**
 * Copy refreshed auth cookies and the matching cache headers onto a new
 * response (redirects, rewrites). Dropping either can sign the user out
 * or let a CDN cache a session cookie.
 */
export function copySupabaseSession(
  from: NextResponse,
  to: NextResponse
) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });
  for (const name of SUPABASE_AUTH_CACHE_HEADERS) {
    const value = from.headers.get(name);
    if (value) to.headers.set(name, value);
  }
  return to;
}
