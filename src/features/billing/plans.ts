export type PartnerPlanId = "pilot" | "starter" | "professional" | "enterprise";

export type PartnerPlan = {
  id: PartnerPlanId;
  name: string;
  tagline: string;
  amountPaise: number;
  currency: "INR";
  periodLabel: string;
  billingDays: number;
  listingLimit: number | null;
  features: string[];
  highlighted?: boolean;
  badge?: string;
};

const PARTNER_FEATURES = [
  "Unlimited active listings",
  "Public dealer profile",
  "RERA & verified badges",
  "Advanced analytics",
  "Featured listing slots",
  "Priority support",
  "Extra listing packs",
] as const;

/** Amounts are in paise (₹1 = 100). Both Pilot (₹20) and Starter (₹99) are offered. */
export const PARTNER_PLANS: PartnerPlan[] = [
  {
    id: "pilot",
    name: "Pilot",
    tagline: "Full dealer access at intro pricing",
    amountPaise: 2_000,
    currency: "INR",
    periodLabel: "/month",
    billingDays: 30,
    listingLimit: null,
    badge: "₹20",
    features: [...PARTNER_FEATURES],
  },
  {
    id: "starter",
    name: "Starter",
    tagline: "Everything you need to list and grow",
    amountPaise: 9_900,
    currency: "INR",
    periodLabel: "/month",
    billingDays: 30,
    listingLimit: null,
    highlighted: true,
    badge: "All Inclusive",
    features: [...PARTNER_FEATURES],
  },
];

/** Plans dealers can buy: Pilot ₹20 and Starter ₹99. */
export const PUBLIC_PARTNER_PLANS = PARTNER_PLANS.filter(
  (p) => p.id === "pilot" || p.id === "starter"
);

export function getPartnerPlan(id: string): PartnerPlan | undefined {
  return PARTNER_PLANS.find((p) => p.id === id);
}

export function isPurchasablePartnerPlan(id: string): boolean {
  return PUBLIC_PARTNER_PLANS.some((p) => p.id === id);
}

/** One-time buyer contact unlock pack (+5 inquiries). Amounts in paise. */
export const BUYER_CONTACT_CREDIT_PACK = {
  id: "contact-pack-5",
  name: "5 Extra Contacts",
  tagline: "Unlock 5 more property inquiries",
  credits: 5,
  amountPaise: 19_900, // ₹199
  currency: "INR" as const,
  freeLimit: 3,
};

export function formatPlanPrice(amountPaise: number): string {
  const rupees = amountPaise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}
