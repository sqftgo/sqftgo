export type DemoRole = "user" | "broker";

export interface DemoAccount {
  email: string;
  role: DemoRole;
  name: string;
}

/** Public demo autocomplete accounts only — admin is seeded, never listed here. */
export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    email: "broker@sqftgo.com",
    role: "broker",
    name: "Rajesh Mehta",
  },
  {
    email: "user@sqftgo.com",
    role: "user",
    name: "Arjun Sharma",
  },
] as const;

/**
 * Service-provider portal demo (local / staging only).
 * Login is mobile OTP at `/services/login` — email/password is for account seed only.
 * Create with: `pnpm seed:demo-users` then `pnpm seed:service-provider-demo`
 */
export const DEMO_SERVICE_PROVIDER = {
  email: "service@sqftgo.com",
  name: "Meera Patel",
  firmName: "Heritage Interiors Studio",
  countryCode: "91",
  mobileNumber: "9876501234",
  /** Display form used on directory_profiles.mobile */
  mobileDisplay: "+91 9876501234",
} as const;

/** Persists non-auth UI prefs (city, favorites). Auth always comes from Supabase cookies. */
export const SESSION_STORAGE_KEY = "sv_ui_prefs";
