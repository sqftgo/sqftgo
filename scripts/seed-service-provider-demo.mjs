/**
 * Seed a demo service-provider directory profile for service@sqftgo.com.
 * Idempotent: links/updates an existing row instead of duplicating.
 *
 * Usage: node scripts/seed-service-provider-demo.mjs
 * Requires: .env.local with NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 * Prefer running after: pnpm seed:demo-users
 */
import { readFileSync, existsSync } from "fs";

function loadEnvLocal() {
  for (const path of [".env.local", "src/.env", ".env"]) {
    if (!existsSync(path)) continue;
    const env = {};
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      if (!line || line.startsWith("#")) continue;
      const i = line.indexOf("=");
      if (i === -1) continue;
      let v = line.slice(i + 1).trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      env[line.slice(0, i).trim()] = v;
    }
    if (env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) return env;
  }
  throw new Error("Missing Supabase env in .env.local");
}

const env = loadEnvLocal();
const BASE = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;

const DEMO_MARKER = "[demo-seed]";
const DEMO_EMAIL = "service@sqftgo.com";
const DEMO_MOBILE = "9876501234";
const DEMO_MOBILE_DISPLAY = `+91 ${DEMO_MOBILE}`;
const FIRM_NAME = "Heritage Interiors Studio";
const CATEGORY = "Interior Decorator";

async function rest(method, path, body, extraHeaders = {}) {
  const res = await fetch(`${BASE}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...extraHeaders,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(data)}`);
  }
  return data;
}

async function getProfile(email) {
  const rows = await rest(
    "GET",
    `profiles?email=eq.${encodeURIComponent(email)}&select=id,email,name,role,phone,country_code,mobile_verified`
  );
  if (!rows?.[0]) {
    throw new Error(
      `Profile not found for ${email}. Run: pnpm seed:demo-users`
    );
  }
  return rows[0];
}

async function ensureVerifiedMobile(profile) {
  if (
    profile.phone === DEMO_MOBILE &&
    profile.country_code === "91" &&
    profile.mobile_verified === true
  ) {
    console.log("profiles: mobile already verified for OTP login");
    return;
  }
  await rest("PATCH", `profiles?id=eq.${profile.id}`, {
    phone: DEMO_MOBILE,
    country_code: "91",
    mobile_verified: true,
    mobile_verified_at: new Date().toISOString(),
  });
  console.log(`profiles: mobile → ${DEMO_MOBILE_DISPLAY} (verified)`);
}

async function resolveServiceTypeId() {
  const rows = await rest(
    "GET",
    `service_types?name=eq.${encodeURIComponent(CATEGORY)}&select=id,name&limit=1`
  );
  if (!rows?.[0]?.id) {
    console.warn(`service_types: "${CATEGORY}" not found — profile category still set`);
    return null;
  }
  return rows[0].id;
}

async function ensureDirectory(profile, serviceTypeId) {
  const payload = {
    user_id: profile.id,
    firm_name: FIRM_NAME,
    owner_name: profile.name || "Meera Patel",
    category: CATEGORY,
    service_type_id: serviceTypeId,
    city: "Udaipur",
    address: "Saheliyon Ki Bari Road, Udaipur",
    email: DEMO_EMAIL,
    website: "https://sqftgo.com",
    mobile: DEMO_MOBILE_DISPLAY,
    description: `${DEMO_MARKER} Boutique interior studio for heritage homes and lake-facing apartments.`,
    intro: "Thoughtful interiors for Udaipur homes — from mood boards to turnkey fit-outs.",
    experience: "9 years",
    specialties: ["Heritage restoration", "Modular kitchens", "Lighting design"],
    services_offered: ["Full-home interiors", "Kitchen remodel", "Consultation"],
    team_size: 4,
    listings_count: 0,
    verification_status: "verified",
    listing_active: true,
    slug: "heritage-interiors-studio-demo",
    business_hours: {
      mon: "10:00-19:00",
      tue: "10:00-19:00",
      wed: "10:00-19:00",
      thu: "10:00-19:00",
      fri: "10:00-19:00",
      sat: "10:00-14:00",
      sun: "Closed",
    },
    social_links: {
      instagram: "https://instagram.com/sqftgo",
      whatsapp: `https://wa.me/91${DEMO_MOBILE}`,
    },
  };

  const byUser = await rest(
    "GET",
    `directory_profiles?user_id=eq.${profile.id}&select=*`
  );
  if (byUser?.[0]) {
    const updated = await rest(
      "PATCH",
      `directory_profiles?id=eq.${byUser[0].id}`,
      payload
    );
    console.log("directory_profiles: updated linked service profile");
    return updated?.[0] ?? byUser[0];
  }

  const byEmail = await rest(
    "GET",
    `directory_profiles?email=eq.${encodeURIComponent(DEMO_EMAIL)}&select=*`
  );
  if (byEmail?.[0]) {
    const updated = await rest(
      "PATCH",
      `directory_profiles?id=eq.${byEmail[0].id}`,
      payload
    );
    console.log("directory_profiles: linked existing row to service provider");
    return updated?.[0] ?? byEmail[0];
  }

  const bySlug = await rest(
    "GET",
    `directory_profiles?slug=eq.heritage-interiors-studio-demo&select=*`
  );
  if (bySlug?.[0]) {
    const updated = await rest(
      "PATCH",
      `directory_profiles?id=eq.${bySlug[0].id}`,
      payload
    );
    console.log("directory_profiles: claimed demo slug row");
    return updated?.[0] ?? bySlug[0];
  }

  const created = await rest("POST", "directory_profiles", payload);
  console.log("directory_profiles: created service provider profile");
  return created[0];
}

async function ensureBooking(directory, buyer) {
  if (!directory?.id || !buyer?.id) return;
  const message = `${DEMO_MARKER} Looking for a 3BHK living-room refresh near Fateh Sagar.`;
  const existing = await rest(
    "GET",
    `service_bookings?directory_profile_id=eq.${directory.id}&message=eq.${encodeURIComponent(message)}&select=id`
  );
  if (existing?.length) {
    console.log("service_bookings: demo booking exists");
    return;
  }
  await rest("POST", "service_bookings", {
    directory_profile_id: directory.id,
    user_id: buyer.id,
    preferred_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    message,
    contact_phone: "+91 90000 11111",
    status: "pending",
  });
  console.log("service_bookings: created pending demo enquiry");
}

async function main() {
  const provider = await getProfile(DEMO_EMAIL);
  await ensureVerifiedMobile(provider);

  const serviceTypeId = await resolveServiceTypeId();
  const directory = await ensureDirectory(provider, serviceTypeId);

  let buyer = null;
  try {
    buyer = await getProfile("user@sqftgo.com");
  } catch {
    console.warn("user@sqftgo.com missing — skipping demo booking");
  }
  if (buyer) await ensureBooking(directory, buyer);

  console.log("\nService provider demo ready.");
  console.log("Portal login (OTP): /services/login");
  console.log(`  Mobile: ${DEMO_MOBILE_DISPLAY}`);
  console.log(`  Email (account): ${DEMO_EMAIL} / sqftgo26`);
  console.log("  Dashboard: /services/manage");
  console.log(`  Public profile: /services/${directory?.id ?? "…"}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
