"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/constants/routes";
import { ClientPortalHeader } from "@/components/shared/ClientPortalHeader";
import { MessageSquare, MapPin, ArrowRight } from "@/lib/icons/lucide";
import { EmptyState, Button, Panel } from "@/components/ui";
import {
  BUYER_CONTACT_CREDIT_PACK,
  formatPlanPrice,
} from "@/features/billing/plans";
import { openRazorpayCheckout } from "@/lib/razorpay/checkout";
import {
  buyerContactCreditsService,
  type BuyerContactCreditsSummary,
} from "@/services";

export default function MyInquiriesPage() {
  const router = useRouter();
  const { userName, userEmail, userProfile, userRole } = useAuth();
  const { isLoggedIn, sessionReady, properties, inquiries, inquiriesReady } = useApp();
  const [credits, setCredits] = useState<BuyerContactCreditsSummary | null>(null);
  const [buyingCredits, setBuyingCredits] = useState(false);
  const [creditError, setCreditError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoggedIn || userRole !== "user") {
      setCredits(null);
      return;
    }
    let cancelled = false;
    void buyerContactCreditsService
      .get()
      .then((summary) => {
        if (!cancelled) setCredits(summary);
      })
      .catch(() => {
        if (!cancelled) setCredits(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, userRole]);

  const purchaseCredits = async () => {
    if (buyingCredits) return;
    setBuyingCredits(true);
    setCreditError(null);
    try {
      const order = await buyerContactCreditsService.createOrder();
      await openRazorpayCheckout({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "SqftGo",
        description: order.pack.name,
        order_id: order.orderId,
        prefill: {
          name: userName || undefined,
          email: userEmail || undefined,
          contact: userProfile?.phone || undefined,
        },
        notes: { purpose: "buyer_contact_credits" },
        theme: { color: "#2D375F" },
        handler: async (response) => {
          try {
            const verified = await buyerContactCreditsService.verify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            setCredits(verified.credits);
          } catch (err) {
            setCreditError(
              err instanceof Error ? err.message : "Payment verification failed"
            );
          } finally {
            setBuyingCredits(false);
          }
        },
        modal: {
          ondismiss: () => setBuyingCredits(false),
        },
      });
    } catch (err) {
      setCreditError(err instanceof Error ? err.message : "Unable to start checkout");
      setBuyingCredits(false);
    }
  };

  const propertyById = useMemo(() => {
    const map = new Map(properties.map((p) => [p.id, p]));
    return map;
  }, [properties]);

  const myInquiries = useMemo(
    () =>
      Object.entries(inquiries)
        .flatMap(([propId, rows]) => {
          const p = propertyById.get(propId);
          return rows.map((i) => ({
            ...i,
            propertyTitle: p?.title ?? "Property listing",
            propertyImage: p?.images?.[0],
            propId,
            locality: p?.locality ?? "",
            city: p?.city ?? "",
          }));
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [inquiries, propertyById]
  );

  if (!sessionReady || (isLoggedIn && !inquiriesReady)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <p className="text-sm font-semibold text-charcoal/50">Loading your inquiries…</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <EmptyState
          title="Sign In Required"
          description="Sign in to view inquiries you’ve sent to dealers."
          actionLabel="Sign In"
          onAction={() => router.push("/login?next=/my-inquiries")}
          icon={<MessageSquare className="w-8 h-8" />}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-10 space-y-6">
      <ClientPortalHeader
        title="My Inquiries"
        description={
          <>
            {myInquiries.length} message{myInquiries.length === 1 ? "" : "s"} you sent as a
            buyer. Inquiries on your own listings are on{" "}
            <Link href={ROUTES.myListings} className="text-indigo hover:underline font-semibold">
              My listings
            </Link>
            .
          </>
        }
      />

      {userRole === "user" && credits ? (
        <Panel padding="md" rounded="2xl" className="bg-white/80">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-bold text-charcoal">
              {credits.remaining} contact{credits.remaining === 1 ? "" : "s"} left
              <span className="ml-1 font-semibold text-charcoal/45">
                ({credits.usedCredits} used · {credits.freeLimit} free + {credits.bonusCredits}{" "}
                bonus)
              </span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={buyingCredits}
              onClick={() => void purchaseCredits()}
            >
              {buyingCredits
                ? "Opening checkout…"
                : `Buy +${BUYER_CONTACT_CREDIT_PACK.credits} for ${formatPlanPrice(BUYER_CONTACT_CREDIT_PACK.amountPaise)}`}
            </Button>
            {creditError ? (
              <p className="w-full text-xs font-semibold text-rose-600">{creditError}</p>
            ) : null}
          </div>
        </Panel>
      ) : null}

      {myInquiries.length === 0 ? (
        <Panel rounded="3xl" padding="lg">
          <EmptyState
            title="No inquiries yet"
            description="Browse listings and message dealers when you find a property you like."
            actionLabel="Browse Properties"
            onAction={() => router.push(ROUTES.listings)}
            icon={<MessageSquare className="w-8 h-8" />}
          />
        </Panel>
      ) : (
        <div className="space-y-3">
          {myInquiries.map((inq, i) => (
            <Panel
              key={inq.id ?? `${inq.propId}-${inq.date}-${i}`}
              rounded="2xl"
              padding="md"
              className="bg-white/80 hover:border-indigo/20 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-sand/30 shrink-0">
                  {inq.propertyImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={inq.propertyImage}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between flex-wrap gap-2">
                    <div>
                      <p className="text-[10px] font-black text-indigo/60 uppercase tracking-wider">
                        Property Inquiry
                      </p>
                      <p className="text-sm font-bold text-charcoal mt-0.5">
                        {inq.propertyTitle}
                      </p>
                      {(inq.locality || inq.city) && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-charcoal/30" />
                          <p className="text-[10px] text-charcoal/50">
                            {[inq.locality, inq.city].filter(Boolean).join(", ")}
                          </p>
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] text-charcoal/30 font-semibold">{inq.date}</span>
                  </div>
                  <div className="bg-sand/30 rounded-xl p-3 mt-3">
                    <p className="text-xs text-charcoal/70 font-semibold leading-relaxed">
                      &ldquo;{inq.message}&rdquo;
                    </p>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <Link
                      href={`/property/${inq.propId}`}
                      className="flex items-center gap-1.5 text-xs text-indigo font-bold hover:underline"
                    >
                      View Property <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
