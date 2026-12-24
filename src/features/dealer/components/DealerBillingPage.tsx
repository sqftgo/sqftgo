"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  HelpCircle,
  IndianRupee,
  ListChecks,
  PackagePlus,
  ShieldCheck,
  Sparkles,
  Zap,
} from "@/lib/icons/lucide";
import { useApp } from "@/context/AppContext";
import {
  getPartnerPlan,
  PARTNER_PLANS,
  formatPlanPrice,
  type PartnerPlanId,
} from "@/features/billing/plans";
import {
  clearPendingRazorpayCheckout,
  pendingFromRazorpayHandler,
  savePendingRazorpayCheckout,
} from "@/lib/payments/pending-razorpay-checkout";
import { openRazorpayCheckout } from "@/lib/razorpay/checkout";
import { subscriptionService } from "@/services/subscription";
import type { SubscriptionOverview } from "@/types/billing";
import { BuyListingPlanButton } from "@/features/payments/BuyListingPlanButton";
import { listingPlanApi } from "@/services/listing-plans";
import type { DealerListingQuotaView, ListingPlan } from "@/types/listing-plan";
import { ApiError } from "@/lib/api/client";
import {
  Alert,
  Badge,
  Button,
  ErrorState,
  Panel,
} from "@/components/ui";
import { DealerBillingSkeleton } from "@/features/dealer/components/DealerBillingSkeleton";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/constants/routes";
import { DashboardPage } from "@/components/layout/DashboardPage";

type BillingLane = "overview" | "plan" | "packs" | "help";

const LANES: Array<{ id: BillingLane; label: string; description: string }> = [
  { id: "overview", label: "Overview", description: "Status & listing slots" },
  { id: "plan", label: "Partner plan", description: "₹99 / month subscription" },
  { id: "packs", label: "Listing packs", description: "One-time slot add-ons" },
  { id: "help", label: "Billing help", description: "Payments & FAQs" },
];

const FAQS = [
  {
    q: "Is this a monthly subscription or one-time payment?",
    a: "It's a monthly subscription at ₹99/month. Your plan auto-renews every 30 days. You can cancel anytime before renewal.",
  },
  {
    q: "What happens when I subscribe?",
    a: "You get immediate access to partner features — listings, verified badges, analytics, and priority support — after payment verification.",
  },
  {
    q: "How does payment work?",
    a: "We use Razorpay. Pay via UPI, card, or net banking. Transactions are encrypted and PCI-DSS compliant.",
  },
  {
    q: "Can I get extra listing packs?",
    a: "Yes. One-time listing packs add slots on top of your included quota without changing the monthly plan.",
  },
  {
    q: "How do I cancel?",
    a: "Email support@sqftgo.com before your next billing date. Access stays active until the period ends.",
  },
];

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function DealerBillingPage() {
  const { userName, userEmail } = useApp();
  const [lane, setLane] = useState<BillingLane>("overview");
  const [overview, setOverview] = useState<SubscriptionOverview | null>(null);
  const [packs, setPacks] = useState<ListingPlan[]>([]);
  const [quota, setQuota] = useState<DealerListingQuotaView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyPlan, setBusyPlan] = useState<PartnerPlanId | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, nextPacks, nextQuota] = await Promise.all([
        subscriptionService.getOverview(),
        listingPlanApi.listActive().catch(() => [] as ListingPlan[]),
        listingPlanApi.getQuota().catch(() => null),
      ]);
      setOverview(data);
      setPacks(nextPacks);
      setQuota(nextQuota);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subscription");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activePlanId =
    overview?.subscription?.status === "active" ? overview.subscription.planId : null;

  const statusTone = useMemo(() => {
    const status = overview?.subscription?.status;
    if (status === "active") return "success" as const;
    if (status === "pending") return "warning" as const;
    if (status === "past_due" || status === "expired") return "danger" as const;
    return "neutral" as const;
  }, [overview?.subscription?.status]);

  const handleSubscribe = async (planId: PartnerPlanId) => {
    if (!overview?.billingEnabled) {
      setNotice("Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env.local to enable checkout.");
      return;
    }
    setBusyPlan(planId);
    setNotice(null);
    setError(null);
    try {
      const order = await subscriptionService.createOrder(planId);
      if (!order.keyId) throw new Error("Razorpay key missing from server response");
      await openRazorpayCheckout({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "SqftGo Partner",
        description: `${order.plan.name} — ${formatPlanPrice(order.plan.amountPaise)}/month`,
        order_id: order.orderId,
        prefill: { name: userName || undefined, email: userEmail || undefined },
        notes: { plan_id: planId },
        theme: { color: "#2F3A5F" },
        handler: async (response) => {
          try {
            savePendingRazorpayCheckout(pendingFromRazorpayHandler("subscription", response));
            await subscriptionService.verifyPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            clearPendingRazorpayCheckout();
            setNotice("Payment verified — your plan is now active!");
            setLane("overview");
            await load();
          } catch (verifyErr) {
            setError(
              verifyErr instanceof Error
                ? verifyErr.message
                : "Payment received but verification failed. Refresh in a moment."
            );
          } finally {
            setBusyPlan(null);
          }
        },
        modal: { ondismiss: () => setBusyPlan(null) },
      });
    } catch (err) {
      setBusyPlan(null);
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not start checkout"
      );
    }
  };

  if (loading && !overview) return <DealerBillingSkeleton />;
  if (error && !overview) return <ErrorState message={error} onRetry={() => void load()} />;

  const plan = getPartnerPlan("pilot") ?? PARTNER_PLANS[0];
  const isCurrent = activePlanId === plan.id;
  const isBusy = busyPlan === plan.id;
  const sub = overview?.subscription;

  return (
    <DashboardPage className="space-y-6 text-charcoal">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-sand/40 px-5 py-6 shadow-[0_18px_40px_-28px_rgba(28,36,64,0.4)] sm:px-8 sm:py-7">
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-terracotta">
              Business account
            </p>
            <h1 className="mt-2 font-serif text-2xl font-black tracking-tight text-indigo text-balance sm:text-3xl">
              Plans & Billing
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              Manage your partner subscription, listing slot quota, one-time packs, and payment
              history in one desk.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={ROUTES.dealerProperties}
              className="rounded-xl border border-indigo/10 bg-white px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-charcoal/60 hover:bg-cream"
            >
              My Properties
            </Link>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setLane("plan")}
            >
              <Zap className="h-3.5 w-3.5" />
              {isCurrent ? "View plan" : "Subscribe"}
            </Button>
          </div>
        </div>
      </section>

      <div
        className="grid grid-cols-2 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm lg:grid-cols-4"
        role="tablist"
        aria-label="Billing sections"
      >
        {LANES.map((item) => {
          const active = lane === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setLane(item.id)}
              className={cn(
                "rounded-[1.1rem] px-3 py-3 text-left transition-colors active:scale-[0.99]",
                active
                  ? "bg-indigo text-white shadow-md shadow-indigo/20"
                  : "text-charcoal/60 hover:bg-cream/80"
              )}
            >
              <p className="text-[11px] font-black uppercase tracking-wider">{item.label}</p>
              <p className={cn("mt-1 text-[10px] font-semibold", active ? "text-white/70" : "text-charcoal/40")}>
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      {!overview?.billingEnabled ? (
        <Alert
          variant="warning"
          title="Checkout keys not configured"
          description="Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and optionally RAZORPAY_WEBHOOK_SECRET to .env.local, then restart the server."
        />
      ) : null}
      {notice ? <Alert variant="success" title="All set" description={notice} /> : null}
      {error && overview ? (
        <Alert variant="danger" title="Something went wrong" description={error} />
      ) : null}

      {lane === "overview" ? (
        <div className="space-y-5">
          <Panel padding="lg" rounded="3xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-2xl",
                    sub?.status === "active"
                      ? "bg-emerald-500/15 text-emerald-600"
                      : "bg-indigo/10 text-indigo"
                  )}
                >
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <p className="text-sm font-black text-charcoal">Subscription status</p>
                    <Badge tone={statusTone} size="sm">
                      {sub?.status ?? "inactive"}
                    </Badge>
                  </div>
                  <p className="font-serif text-xl font-black text-indigo">
                    {sub?.status === "active"
                      ? "SqftGo Starter · ₹99 / month"
                      : "No active partner plan"}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-charcoal/55">
                    {sub?.status === "active"
                      ? `Renews ${formatDate(sub.currentPeriodEnd)} · ${formatPlanPrice(sub.amountPaise)}/month`
                      : "Subscribe to unlock partner features and listing capacity."}
                  </p>
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setLane("plan")}>
                {isCurrent ? "Manage plan" : "Choose plan"}
              </Button>
            </div>
          </Panel>

          {quota ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Listings used", value: quota.used, icon: ListChecks },
                {
                  label: "Included cap",
                  value: quota.unlimited ? "Unlimited" : quota.quota,
                  icon: BadgeCheck,
                },
                { label: "Bought packs", value: quota.purchased, icon: PackagePlus },
                {
                  label: "Slots left",
                  value: quota.unlimited ? "∞" : quota.remaining,
                  icon: Sparkles,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="rounded-[1.25rem] border border-indigo/10 bg-white px-4 py-4 shadow-sm"
                  >
                    <Icon className="h-4 w-4 text-indigo" />
                    <p className="mt-3 font-serif text-2xl font-black text-indigo tabular-nums">
                      {item.value}
                    </p>
                    <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-charcoal/40">
                      {item.label}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : null}

          <Panel title="Recent payments" padding="md" rounded="3xl">
            {overview?.recentPayments?.length ? (
              <ul className="space-y-3">
                {overview.recentPayments.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 border-b border-indigo/5 pb-3 last:border-0 last:pb-0"
                  >
                    <div>
                      <p className="text-xs font-black capitalize text-charcoal">
                        SqftGo {p.planId}
                      </p>
                      <p className="text-[11px] font-semibold text-charcoal/45">
                        {formatDate(p.paidAt ?? p.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black tabular-nums text-charcoal">
                        {formatPlanPrice(p.amountPaise)}
                      </p>
                      <Badge
                        size="sm"
                        tone={
                          p.status === "paid"
                            ? "success"
                            : p.status === "failed"
                              ? "danger"
                              : "neutral"
                        }
                      >
                        {p.status}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-xs font-semibold text-charcoal/50">
                No payments yet. Open Partner plan to subscribe.
              </p>
            )}
          </Panel>
        </div>
      ) : null}

      {lane === "plan" ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[2rem] border-2 border-indigo bg-white shadow-[0_4px_60px_-12px_rgba(47,58,95,0.25)] ring-4 ring-indigo/8"
        >
          <div className="relative z-10 p-8 md:p-10">
            <div className="mb-8 flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo text-white shadow-md shadow-indigo/30">
                  <Zap className="h-7 w-7" />
                </div>
                <div>
                  <p className="mb-0.5 text-[10px] font-black uppercase tracking-[0.2em] text-charcoal/40">
                    SqftGo Partner
                  </p>
                  <h2 className="font-serif text-2xl font-black leading-none text-indigo">
                    {plan.name} Plan
                  </h2>
                  <p className="mt-1 text-sm font-medium text-charcoal/55">{plan.tagline}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-indigo px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white shadow-sm">
                {plan.badge}
              </span>
            </div>

            <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
              <div className="flex flex-col gap-6">
                <div>
                  <div className="flex items-end gap-2">
                    <span className="font-serif text-6xl font-black leading-none tracking-tight text-indigo tabular-nums">
                      ₹99
                    </span>
                    <span className="pb-1 text-base font-semibold text-charcoal/45">/month</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-charcoal/45">
                    Billed monthly · Cancel anytime · No setup fee
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { icon: IndianRupee, label: "₹99 flat", sub: "No hidden charges" },
                    { icon: CalendarCheck, label: "30-day cycle", sub: "Auto-renews monthly" },
                    { icon: BadgeCheck, label: "RERA verified", sub: "Trusted platform" },
                    { icon: Sparkles, label: "Instant access", sub: "Active after payment" },
                  ].map(({ icon: ChipIcon, label, sub }) => (
                    <div
                      key={label}
                      className="flex items-start gap-2.5 rounded-xl border border-indigo/10 bg-indigo/[0.03] p-3"
                    >
                      <ChipIcon className="mt-0.5 h-4 w-4 shrink-0 text-indigo" />
                      <div>
                        <p className="text-[11px] font-black text-indigo">{label}</p>
                        <p className="text-[10px] font-medium text-charcoal/50">{sub}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  fullWidth
                  size="lg"
                  variant="primary"
                  disabled={isCurrent || isBusy || Boolean(busyPlan)}
                  onClick={() => void handleSubscribe(plan.id)}
                  className="py-4 text-base font-black shadow-lg shadow-indigo/25 active:scale-[0.97]"
                >
                  {isCurrent
                    ? "✓ Current active plan"
                    : isBusy
                      ? "Opening checkout…"
                      : overview?.billingEnabled
                        ? "Subscribe · ₹99 / month"
                        : "Configure Razorpay to pay"}
                </Button>
              </div>

              <div className="flex flex-col gap-3">
                <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-charcoal/35">
                  Everything included
                </p>
                <ul className="space-y-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-3">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-200/60 bg-emerald-500/15 text-emerald-600">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span className="text-sm font-semibold text-charcoal/75">{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 rounded-2xl border border-terracotta/15 bg-terracotta/5 p-4 text-xs font-semibold leading-relaxed text-charcoal/65">
                  <strong className="font-black text-terracotta">No risk.</strong> Cancel before
                  renewal and you will not be charged again. Listings stay live until the period
                  ends.
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}

      {lane === "packs" ? (
        <Panel title="Extra listing packs" padding="lg" rounded="3xl">
          <p className="mb-4 text-sm font-medium text-charcoal/60">
            One-time add-ons that increase your listing slots without changing the monthly plan.
          </p>
          {packs.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-indigo/15 bg-cream/50 px-4 py-8 text-center text-xs font-semibold text-charcoal/45">
              No listing packs are published yet. Check back after admin enables packs.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {packs.map((pack) => (
                <div
                  key={pack.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-indigo/10 bg-indigo/[0.03] p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-charcoal">{pack.name}</p>
                    <p className="mt-0.5 text-xs font-semibold text-charcoal/50">
                      +{pack.slots} listing slots · ₹{pack.priceInr} one-time
                    </p>
                  </div>
                  <div className="w-36">
                    <BuyListingPlanButton plan={pack} onPaid={() => void load()} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      ) : null}

      {lane === "help" ? (
        <div className="space-y-5">
          <Panel title="How billing works" padding="md" rounded="3xl">
            <ol className="space-y-4 text-xs font-semibold leading-relaxed text-charcoal/65">
              {[
                "Choose Subscribe — we create a secure Razorpay order for ₹99.",
                "Checkout opens in-browser. Pay via UPI, card, or net banking.",
                "We verify the payment signature and activate your plan for 30 days.",
                "You get confirmation and partner features unlock immediately.",
              ].map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo/10 text-[10px] font-black text-indigo">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-charcoal/40">
              <CreditCard className="h-4 w-4" />
              Billed via Razorpay
            </p>
          </Panel>

          <Panel title="Frequently asked questions" padding="md" rounded="3xl">
            <div className="divide-y divide-sand/60">
              {FAQS.map((faq, i) => (
                <div key={faq.q} className="py-4 first:pt-1">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-3 text-left"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-bold text-charcoal transition-colors group-hover:text-indigo">
                      <HelpCircle className="h-4 w-4 shrink-0 text-indigo/50" />
                      {faq.q}
                    </span>
                    {openFaq === i ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-charcoal/40" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-charcoal/40" />
                    )}
                  </button>
                  {openFaq === i ? (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="ml-6 mt-3 text-xs font-semibold leading-relaxed text-charcoal/60"
                    >
                      {faq.a}
                    </motion.p>
                  ) : null}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

    </DashboardPage>
  );
}

export default DealerBillingPage;
