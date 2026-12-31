/**
 * "Keep me signed in" support.
 *
 * `@supabase/ssr` always writes auth cookies with a ~400 day max-age, on sign-in
 * and again on every token refresh. When the user leaves "Keep me signed in"
 * unticked we set a marker cookie, and every place that writes auth cookies
 * strips the expiry so the browser drops them when it closes.
 *
 * No marker means a persistent session. The marker is itself a session cookie,
 * and holds no secret, so the browser client may read it.
 */
export const SESSION_ONLY_COOKIE = "sqftgo-session-only";

export const SESSION_ONLY_COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax",
} as const;

export function isSessionOnly(
  cookies: ReadonlyArray<{ name: string; value: string }>
): boolean {
  return cookies.some((c) => c.name === SESSION_ONLY_COOKIE && c.value === "1");
}

/** Drops the expiry for session-only sign-ins. Deletions (max-age 0) are kept. */
export function withSessionLifetime<
  T extends { maxAge?: number; expires?: unknown },
>(options: T, sessionOnly: boolean): T {
  if (!sessionOnly || options.maxAge === 0) return options;
  const next = { ...options };
  delete next.maxAge;
  delete next.expires;
  return next;
}
