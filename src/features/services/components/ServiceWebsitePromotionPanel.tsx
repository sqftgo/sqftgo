"use client";

import { useEffect, useState } from "react";
import type {
  DirectoryProfile,
  ServiceWebsitePromotion,
  ServiceWebsitePromotionPayment,
  ServiceWebsitePromotionPlan,
} from "@/types";
import { Alert, Button, FormField, Panel, TextInput } from "@/components/ui";
import { Crown } from "@/lib/icons/lucide";
import { openRazorpayCheckout } from "@/lib/razorpay/checkout";
import {
  clearPendingRazorpayCheckout,
  pendingFromRazorpayHandler,
  savePendingRazorpayCheckout,
} from "@/lib/payments/pending-razorpay-checkout";
import { servicePlatformService } from "@/services";
import { useAuth } from "@/hooks/useAuth";

type Props = {
  profile: DirectoryProfile;
};

export function ServiceWebsitePromotionPanel({ profile }: Props) {
  const { userName, userEmail } = useAuth();
  const [promo, setPromo] = useState<ServiceWebsitePromotion | null>(null);
  const [promoPlans, setPromoPlans] = useState<ServiceWebsitePromotionPlan[]>([]);
  const [promoPayments, setPromoPayments] = useState<ServiceWebsitePromotionPayment[]>([]);
  const [promoWebsite, setPromoWebsite] = useState(profile.website || "");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const website = await servicePlatformService.getWebsitePromotion();
        if (cancelled) return;
        setPromo(website.promotion);
        setPromoPlans(website.plans);
        setPromoPayments(website.payments);
        setPromoWebsite(
          website.promotion?.websiteUrl || website.profileWebsite || profile.website || ""
        );
        setSelectedPlanId((prev) => prev || website.plans[0]?.id || "");
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load promotion plans");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile.website]);

  const purchaseWebsitePromo = async () => {
    if (!selectedPlanId || busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const order = await servicePlatformService.createWebsitePromotionOrder({
        planId: selectedPlanId,
        websiteUrl: promoWebsite || undefined,
      });
      await openRazorpayCheckout({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "SqftGo",
        description: order.plan.name,
        order_id: order.orderId,
        prefill: {
          name: userName || profile.ownerName,
          email: userEmail || profile.email,
          contact: profile.mobile,
        },
        notes: { purpose: "service_website_promotion" },
        theme: { color: "#C97B5A" },
        handler: async (response) => {
          try {
            savePendingRazorpayCheckout(
              pendingFromRazorpayHandler("website_promo", response),
            );
            const verified = await servicePlatformService.verifyWebsitePromotionPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            clearPendingRazorpayCheckout();
            setPromo(verified.promotion);
            setMessage("Premium Website Promotion activated.");
            const refreshed = await servicePlatformService.getWebsitePromotion();
            setPromoPayments(refreshed.payments);
            setPromo(refreshed.promotion);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Payment verification failed");
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start checkout");
      setBusy(false);
    }
  };

  const savePromoWebsite = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await servicePlatformService.updateWebsitePromotionUrl(promoWebsite);
      setPromo(res.promotion);
      setMessage("Website URL updated on your public profile.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update website");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {message ? (
        <Alert
          variant="success"
          title="Done"
          description={message}
          onDismiss={() => setMessage(null)}
        />
      ) : null}
      {error ? (
        <Alert
          variant="danger"
          title="Error"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      <Panel className="space-y-4 p-6" rounded="3xl">
        <div className="flex items-center gap-2">
          <Crown className="h-5 w-5 text-amber-600" />
          <h2 className="font-serif text-lg font-black text-indigo">
            Premium Website Promotion
          </h2>
        </div>
        <p className="text-xs font-semibold leading-relaxed text-charcoal/60">
          Free profiles do not show a clickable external website link. Purchase Premium Website
          Promotion to display a Visit Website button on your public profile.
        </p>

        {loading ? (
          <p className="text-sm font-semibold text-charcoal/45">Loading promotion status…</p>
        ) : (
          <>
            {promo?.isActive ? (
              <Alert
                variant="success"
                title="Premium active"
                description={`Valid until ${
                  promo.expiresAt
                    ? new Date(promo.expiresAt).toLocaleDateString("en-IN")
                    : "further notice"
                }`}
              />
            ) : (
              <Alert
                variant="warning"
                title="Not active"
                description="Your website link is hidden from customers until you activate a plan."
              />
            )}

            <FormField label="Official website URL">
              <TextInput
                value={promoWebsite}
                onChange={(e) => setPromoWebsite(e.target.value)}
                placeholder="https://www.yourbusiness.com"
              />
            </FormField>

            {promo?.isActive ? (
              <Button type="button" loading={busy} onClick={() => void savePromoWebsite()}>
                Update website URL
              </Button>
            ) : (
              <div className="space-y-3">
                <FormField label="Choose a plan">
                  <select
                    className="w-full rounded-xl border border-sand bg-cream px-3 py-2.5 text-sm font-semibold"
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                  >
                    {promoPlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ₹{(p.pricePaise / 100).toFixed(0)} · {p.durationDays} days ·{" "}
                        {p.billingType === "recurring" ? "recurring" : "one-time"}
                      </option>
                    ))}
                  </select>
                </FormField>
                <Button
                  type="button"
                  loading={busy}
                  disabled={!selectedPlanId}
                  onClick={() => void purchaseWebsitePromo()}
                >
                  Pay & activate
                </Button>
              </div>
            )}

            {promoPayments.length > 0 ? (
              <div className="border-t border-sand pt-2">
                <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-charcoal/40">
                  Payment history
                </h3>
                <ul className="space-y-1.5">
                  {promoPayments.slice(0, 8).map((p) => (
                    <li
                      key={p.id}
                      className="flex justify-between gap-2 text-xs font-semibold text-charcoal/65"
                    >
                      <span>
                        {p.planName || "Plan"} · {p.status}
                      </span>
                      <span>
                        ₹{(p.amountPaise / 100).toFixed(0)}
                        {p.paidAt ? ` · ${new Date(p.paidAt).toLocaleDateString("en-IN")}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </Panel>
    </div>
  );
}
