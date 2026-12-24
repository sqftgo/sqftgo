"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { DealerInquiriesPanel } from "@/features/inquiries";
import { DealerMessagesPanel } from "@/features/messages";
import { Button } from "@/components/ui";
import { DealerLeadsSkeleton } from "@/features/dealer/components/DealerLeadsSkeleton";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/cn";
import { BarChart3, MessageCircle, MessageSquare } from "@/lib/icons/lucide";

type LeadLane = "inquiries" | "messages";

const LANES: Array<{
  id: LeadLane;
  label: string;
  description: string;
  icon: typeof MessageSquare;
}> = [
  {
    id: "inquiries",
    label: "Inquiries",
    description: "Buyer form leads on your listings",
    icon: MessageSquare,
  },
  {
    id: "messages",
    label: "Messages",
    description: "Direct conversations with buyers",
    icon: MessageCircle,
  },
];

function parseLane(value: string | null): LeadLane {
  return value === "messages" ? "messages" : "inquiries";
}

export function DealerLeadsPage() {
  return (
    <React.Suspense fallback={<DealerLeadsSkeleton />}>
      <DealerLeadsContent />
    </React.Suspense>
  );
}

function DealerLeadsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { inquiries, inquiriesReady, sessionReady } = useApp();
  const lane = parseLane(searchParams.get("tab"));

  const newCount = useMemo(
    () =>
      Object.values(inquiries).reduce(
        (acc, rows) => acc + rows.filter((row) => !row.status || row.status === "new").length,
        0
      ),
    [inquiries]
  );

  const openCount = useMemo(
    () =>
      Object.values(inquiries).reduce(
        (acc, rows) => acc + rows.filter((row) => row.status !== "archived").length,
        0
      ),
    [inquiries]
  );

  if (!sessionReady || !inquiriesReady) {
    return <DealerLeadsSkeleton />;
  }

  const setLane = (next: LeadLane) => {
    const href =
      next === "messages"
        ? `${ROUTES.dealerInquiries}?tab=messages`
        : ROUTES.dealerInquiries;
    router.replace(href, { scroll: false });
  };

  return (
    <DashboardPage className="space-y-6 text-charcoal">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-sand/40 px-5 py-6 shadow-[0_18px_40px_-28px_rgba(28,36,64,0.4)] sm:px-8 sm:py-7">
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-terracotta">
              Workspace inbox
            </p>
            <h1 className="mt-2 font-serif text-2xl font-black tracking-tight text-indigo text-balance sm:text-3xl">
              Leads
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              Reply to property inquiries and keep buyer conversations moving — one desk for every
              lead that hits your listings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {newCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta/20 bg-terracotta/5 px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-terracotta">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-terracotta" />
                {newCount} new
              </span>
            ) : null}
            <Link href={ROUTES.dealerAnalytics}>
              <Button type="button" variant="outline" size="md">
                <BarChart3 className="h-4 w-4" />
                Analytics
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <div
        className="grid grid-cols-2 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Lead channels"
      >
        {LANES.map((item) => {
          const Icon = item.icon;
          const active = lane === item.id;
          const count = item.id === "inquiries" ? openCount : null;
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
                  : "text-charcoal/60 hover:bg-cream/80 hover:text-charcoal"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-[11px] font-black uppercase tracking-wider">
                    {item.label}
                  </span>
                </span>
                {count !== null ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums",
                      active ? "bg-white/15 text-white" : "bg-indigo/5 text-indigo"
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </div>
              <p
                className={cn(
                  "mt-1 text-[10px] font-semibold leading-snug",
                  active ? "text-white/70" : "text-charcoal/40"
                )}
              >
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      {lane === "inquiries" ? <DealerInquiriesPanel /> : <DealerMessagesPanel />}
    </DashboardPage>
  );
}

export default DealerLeadsPage;
