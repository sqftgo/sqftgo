const UUID_RE =
  /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const JWT_RE = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9._-]{10,}/g;
const BEARER_RE = /bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi;
const PHONE_RE = /(?:\+?91[-\s]?)?[6-9]\d{9}\b/g;
const SECRET_ASSIGN_RE =
  /(?:password|passwd|secret|token|signature|authorization|api[_-]?key|refresh[_-]?token|access[_-]?token|service[_-]?role)\s*[:=]\s*["']?[^\s"'&,;]+/gi;
const HEX_SECRET_RE = /(?:key_secret|webhook_secret|anon_key)\s*[:=]\s*\S+/gi;

const SENSITIVE_EXTRA_KEYS = new Set([
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "authorization",
  "signature",
  "email",
  "phone",
  "secret",
]);

export function routeTemplate(path: string): string {
  const pathname = path.split("?")[0] || path;
  return pathname
    .replace(UUID_RE, ":id")
    .replace(/\/\d{3,}\b/g, "/:id");
}

export function redactText(value: string, maxLen = 280): string {
  const cleaned = value
    .replace(JWT_RE, "[token]")
    .replace(BEARER_RE, "Bearer [token]")
    .replace(SECRET_ASSIGN_RE, (m) => `${m.split(/[:=]/)[0]}=[redacted]`)
    .replace(HEX_SECRET_RE, "[redacted]")
    .replace(EMAIL_RE, "[email]")
    .replace(PHONE_RE, "[phone]")
    .replace(UUID_RE, "[id]");
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen)}…`;
}

export function summarizeError(error: unknown): { summary: string; errorName: string } {
  if (error instanceof Error) {
    const firstLine = error.message.split("\n")[0] ?? "Unhandled API error";
    return {
      errorName: error.name || "Error",
      summary: redactText(firstLine, 160),
    };
  }
  return { errorName: "Error", summary: "Unhandled API error" };
}

export function sanitizeExtra(extra?: Record<string, unknown>): string | undefined {
  if (!extra) return undefined;
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(extra)) {
    if (SENSITIVE_EXTRA_KEYS.has(key)) continue;
    if (typeof value === "string") {
      const redacted = redactText(value, 80);
      if (redacted) safe[key] = redacted;
      continue;
    }
    if (typeof value === "number" || typeof value === "boolean") {
      safe[key] = value;
    }
  }
  const keys = Object.keys(safe);
  if (keys.length === 0) return undefined;
  try {
    return JSON.stringify(safe);
  } catch {
    return undefined;
  }
}

export function makeErrorId(parts: string[]): string {
  const raw = parts.join("|");
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(8, "0").slice(0, 8);
}
