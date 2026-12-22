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

/** Amounts are in paise (₹1 = 100). */
export const PARTNER_PLANS: PartnerPlan[] = [
  {
    id: "pilot",
    name: "Live payment test",
    tagline: "Small monthly charge to verify Razorpay live checkout",
    amountPaise: 2_000,
    currency: "INR",
    periodLabel: "/month",
    billingDays: 30,
    listingLimit: null,
    features: [
      "Same partner access as Starter (for live payment testing)",
      "Unlimited active listings while active",
      "Remove or hide this plan after live checkout is verified",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    tagline: "Everything you need to list and grow",
    amountPaise: 9_900,           // ₹99 / month
    currency: "INR",
    periodLabel: "/month",
    billingDays: 30,
    listingLimit: null,
    highlighted: true,
    badge: "All Inclusive",
    features: [
      "Unlimited active listings",
      "Public dealer profile",
      "RERA & verified badges",
      "Advanced analytics",
      "Featured listing slots",
      "Priority support",
      "Extra listing packs",
    ],
  },
];


export function getPartnerPlan(id: string): PartnerPlan | undefined {
  return PARTNER_PLANS.find((p) => p.id === id);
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
