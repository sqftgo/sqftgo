"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { usePropertiesQuery } from "@/hooks";
import { listingPlanApi } from "@/services/listing-plans";
import type { DealerListingQuotaView } from "@/types/listing-plan";
import { findMyDirectoryProfile } from "@/lib/ownership";
import { formatIndianCurrency } from "@/lib/format";
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FolderKanban,
  MessageSquare,
  Plus,
  User,
} from "@/lib/icons/lucide";
import { motion } from "framer-motion";
import {
  Avatar,
  Badge,
  Button,
  Panel,
} from "@/components/ui";
import { DealerOverviewSkeleton } from "@/features/dealer/components/DealerOverviewSkeleton";
import { cn } from "@/lib/cn";
import { DashboardPage } from "@/components/layout/DashboardPage";

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DealerDashboardHome() {
  const {
    inquiries,
    inquiriesReady,
    userEmail,
    userProfile,
    directoryProfiles,
    visits,
    visitsReady,
    updateVisit,
    sessionReady,
  } = useApp();

  const mineQuery = usePropertiesQuery({ mine: true, limit: 100, offset: 0 });
  const myProperties = mineQuery.data?.items ?? [];

  const [quota, setQuota] = useState<DealerListingQuotaView | null>(null);
  const [quotaReady, setQuotaReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listingPlanApi
      .getQuota()
      .then((next) => {
        if (!cancelled) setQuota(next);
      })
      .catch(() => {
        if (!cancelled) setQuota(null);
      })
      .finally(() => {
        if (!cancelled) setQuotaReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const brokerProfile = findMyDirectoryProfile(
    directoryProfiles,
    userProfile?.id,
    userEmail
  );

  const firstName =
    brokerProfile?.ownerName?.split(" ")[0] ||
    userProfile?.name?.split(" ")[0] ||
    "Dealer";

  const propertyTitles = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of myProperties) map.set(p.id, p.title);
    return map;
  }, [myProperties]);

  const counts = useMemo(() => {
    const active = myProperties.filter((p) => p.status === "Active").length;
    const pending = myProperties.filter((p) => p.status === "Pending Review").length;
    const drafts = myProperties.filter((p) => p.status === "Draft").length;
    return { active, pending, drafts };
  }, [myProperties]);

  const totalInquiries = useMemo(
    () => Object.values(inquiries).reduce((a, rows) => a + rows.length, 0),
    [inquiries]
  );

  const newInquiryCount = useMemo(
    () =>
      Object.values(inquiries).reduce(
        (acc, rows) => acc + rows.filter((row) => !row.status || row.status === "new").length,
        0
      ),
    [inquiries]
  );

  const recentInquiries = useMemo(
    () =>
      Object.entries(inquiries)
        .flatMap(([propId, rows]) =>
          rows.map((inq) => ({
            ...inq,
            propertyTitle: propertyTitles.get(propId) ?? "Property",
            propId,
          }))
        )
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5),
    [inquiries, propertyTitles]
  );

  const myPropertyIds = useMemo(
    () => new Set(myProperties.map((p) => p.id)),
    [myProperties]
  );

  const myVisits = useMemo(
    () => visits.filter((v) => myPropertyIds.has(v.propertyId)),
    [visits, myPropertyIds]
  );

  const upcomingVisits = myVisits
    .filter((v) => v.status === "Pending Approval" || v.status === "Confirmed")
    .slice(0, 4);

  const needsConfirm = upcomingVisits.filter((v) => v.status === "Pending Approval");

  const profileComplete = Boolean(brokerProfile?.id && brokerProfile?.firmName);
  const [hour, setHour] = useState(12);
  useEffect(() => {
    setHour(new Date().getHours());
  }, []);

  const attentionItems = [
    newInquiryCount > 0
      ? {
          key: "leads",
          href: "/dealer/dashboard/inquiries",
          label: `${newInquiryCount} new lead${newInquiryCount === 1 ? "" : "s"} waiting`,
          tone: "terracotta" as const,
        }
      : null,
    needsConfirm.length > 0
      ? {
          key: "tours",
          href: "#tours",
          label: `${needsConfirm.length} tour${needsConfirm.length === 1 ? "" : "s"} need confirmation`,
          tone: "amber" as const,
        }
      : null,
    counts.pending > 0
      ? {
          key: "pending",
          href: "/dealer/dashboard/properties",
          label: `${counts.pending} listing${counts.pending === 1 ? "" : "s"} in review`,
          tone: "indigo" as const,
        }
      : null,
    quota && !quota.unlimited && quota.remaining <= 1
      ? {
          key: "quota",
          href: "/dealer/dashboard/subscription",
          label: quota.atCap
            ? "Listing slots full — buy a pack"
            : `${quota.remaining} listing slot left`,
          tone: "amber" as const,
        }
      : null,
    !profileComplete
      ? {
          key: "profile",
          href: "/dealer/dashboard/profile",
          label: "Complete your public dealer profile",
          tone: "indigo" as const,
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    href: string;
    label: string;
    tone: "terracotta" | "amber" | "indigo";
  }>;

  const pipeline = [
    {
      label: "Live",
      value: counts.active,
      hint: "Active on SqftGo",
      href: "/dealer/dashboard/properties",
      accent: "text-emerald-700",
      ring: "ring-emerald-500/15",
    },
    {
      label: "In review",
      value: counts.pending,
      hint: "Awaiting admin",
      href: "/dealer/dashboard/properties",
      accent: "text-amber-700",
      ring: "ring-amber-500/15",
    },
    {
      label: "Drafts",
      value: counts.drafts,
      hint: "Not submitted",
      href: "/dealer/dashboard/drafts",
      accent: "text-indigo",
      ring: "ring-indigo/10",
    },
    {
      label: "Leads",
      value: totalInquiries,
      hint: newInquiryCount > 0 ? `${newInquiryCount} new` : "All inquiries",
      href: "/dealer/dashboard/inquiries",
      accent: "text-terracotta",
      ring: "ring-terracotta/15",
    },
  ];

  const overviewLoading =
    !sessionReady ||
    (mineQuery.isPending && !mineQuery.data) ||
    !inquiriesReady ||
    !visitsReady ||
    !quotaReady;

  if (overviewLoading) {
    return <DealerOverviewSkeleton />;
  }

  return (
    <DashboardPage className="space-y-7">
      {/* Hero — one job: orient + act */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
        className="relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-sand/40 px-5 py-6 shadow-[0_18px_40px_-28px_rgba(28,36,64,0.45)] sm:px-8 sm:py-7"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-terracotta/10 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-indigo/10 blur-3xl"
          aria-hidden
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-terracotta">
              Dealer workspace
            </p>
            <h1 className="mt-2 font-serif text-3xl font-black tracking-tight text-indigo text-balance sm:text-4xl">
              {greetingForHour(hour)}, {firstName}
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              Manage inventory, confirm tours, and answer buyer leads from one desk.
              {brokerProfile?.firmName ? (
                <>
                  {" "}
                  Representing{" "}
                  <span className="font-bold text-charcoal/75">{brokerProfile.firmName}</span>.
                </>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/dealer/dashboard/add-property">
              <Button variant="secondary" size="md" className="shadow-md shadow-indigo/15">
                <Plus className="h-4 w-4" />
                List property
              </Button>
            </Link>
            <Link href="/dealer/dashboard/inquiries">
              <Button variant="outline" size="md">
                <MessageSquare className="h-4 w-4" />
                Open inbox
                {newInquiryCount > 0 ? (
                  <span className="ml-1 rounded-full bg-terracotta px-1.5 py-0.5 text-[9px] font-black text-white tabular-nums">
                    {newInquiryCount}
                  </span>
                ) : null}
              </Button>
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Attention strip — only when something needs action */}
      {attentionItems.length > 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.3, ease: [0.2, 0, 0, 1] }}
          className="flex flex-wrap gap-2"
        >
          {attentionItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-[11px] font-bold transition-colors active:scale-[0.98]",
                item.tone === "terracotta" &&
                  "border-terracotta/20 bg-terracotta/5 text-terracotta hover:bg-terracotta/10",
                item.tone === "amber" &&
                  "border-amber-500/20 bg-amber-50 text-amber-800 hover:bg-amber-100/80",
                item.tone === "indigo" &&
                  "border-indigo/15 bg-indigo/5 text-indigo hover:bg-indigo/10"
              )}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            </Link>
          ))}
        </motion.div>
      ) : null}

      {/* Pipeline — one composition, not four equal marketing cards */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.35, ease: [0.2, 0, 0, 1] }}
        className="overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_12px_32px_-24px_rgba(28,36,64,0.5)]"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {pipeline.map((item, i) => (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "group relative px-5 py-5 transition-colors hover:bg-cream/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo/30 focus-visible:ring-inset",
                i % 2 === 1 && "bg-cream/25 lg:bg-transparent",
                i > 0 && "lg:border-l lg:border-indigo/8",
                i >= 2 && "border-t border-indigo/8 lg:border-t-0"
              )}
            >
              <p className="text-[10px] font-black uppercase tracking-widest text-charcoal/40">
                {item.label}
              </p>
              <p
                className={cn(
                  "mt-2 font-serif text-3xl font-black tabular-nums tracking-tight",
                  item.accent
                )}
              >
                {item.value}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-charcoal/45">{item.hint}</p>
              <ArrowUpRight className="absolute right-4 top-4 h-4 w-4 text-charcoal/20 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo" />
            </Link>
          ))}
        </div>
      </motion.section>

      {/* Workbench */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.35, ease: [0.2, 0, 0, 1] }}
          className="xl:col-span-7"
        >
          <Panel
            title="Inventory"
            description="Recent listings across every status"
            padding="none"
            actions={
              <Link
                href="/dealer/dashboard/properties"
                className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-indigo hover:underline"
              >
                All properties <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {myProperties.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo/10 bg-indigo/5 text-indigo">
                  <Building2 className="h-6 w-6" />
                </div>
                <p className="font-serif text-lg font-black text-indigo">No listings yet</p>
                <p className="mt-1 max-w-sm text-xs font-semibold text-charcoal/50">
                  Publish your first property with accurate profile details — pin, photos, and
                  nearby landmarks included.
                </p>
                <Link href="/dealer/dashboard/add-property" className="mt-5">
                  <Button variant="secondary" size="sm">
                    <Plus className="h-4 w-4" />
                    Add first property
                  </Button>
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-indigo/5">
                {myProperties.slice(0, 5).map((prop) => (
                  <li key={prop.id}>
                    <Link
                      href={`/dealer/dashboard/edit-property/${prop.id}`}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-indigo/[0.03] active:bg-indigo/[0.05]"
                    >
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-indigo/8 bg-sand/40 outline outline-1 outline-black/5">
                        {prop.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prop.images[0]}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-charcoal/25">
                            <Building2 className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 text-left">
                        <p className="truncate text-sm font-bold text-charcoal">{prop.title}</p>
                        <p className="mt-0.5 truncate text-[11px] font-semibold text-charcoal/45">
                          {prop.locality}, {prop.city}
                          {prop.type ? ` · ${prop.type}` : ""}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-serif text-sm font-black text-indigo tabular-nums">
                          {formatIndianCurrency(prop.price, prop.purpose)}
                        </p>
                        <Badge status={prop.status} size="sm" className="mt-1.5">
                          {prop.status}
                        </Badge>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </motion.div>

        <motion.aside
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.35, ease: [0.2, 0, 0, 1] }}
          className="flex flex-col gap-5 xl:col-span-5"
          id="tours"
        >
          <Panel title="Site tours" description="Confirm or track upcoming visits" padding="md">
            {upcomingVisits.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-indigo/15 bg-cream/50 px-4 py-8 text-center">
                <Calendar className="mx-auto h-5 w-5 text-charcoal/30" />
                <p className="mt-2 text-xs font-semibold text-charcoal/45">
                  No tours scheduled. Leads can request visits from your listings.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {upcomingVisits.map((v) => (
                  <li
                    key={v.id}
                    className="rounded-2xl border border-indigo/8 bg-cream/40 px-3.5 py-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-charcoal">{v.visitorName}</p>
                        <p className="mt-0.5 text-[10px] font-semibold text-charcoal/45">
                          {v.date} · {v.time}
                        </p>
                        <p className="mt-1 truncate text-[10px] font-bold uppercase tracking-wide text-indigo">
                          {v.propertyTitle}
                        </p>
                      </div>
                      <Badge status={v.status} size="sm">
                        {v.status === "Pending Approval" ? "Pending" : v.status}
                      </Badge>
                    </div>
                    {v.status === "Pending Approval" ? (
                      <button
                        type="button"
                        onClick={() => {
                          void updateVisit(v.id, { status: "Confirmed" });
                        }}
                        className="mt-2.5 inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 transition-colors hover:text-emerald-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm tour
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Account" padding="md">
            <div className="space-y-3">
              <Link
                href="/dealer/dashboard/profile"
                className="flex items-center gap-3 rounded-2xl border border-indigo/8 bg-cream/35 px-3.5 py-3 transition-colors hover:bg-cream/70"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo/10 bg-white text-indigo">
                  <User className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-xs font-bold text-charcoal">
                    {profileComplete ? "Public dealer profile" : "Finish dealer profile"}
                  </p>
                  <p className="text-[10px] font-semibold text-charcoal/45">
                    {profileComplete
                      ? brokerProfile?.firmName
                      : "Needed for directory visibility"}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-charcoal/30" />
              </Link>

              <Link
                href="/dealer/dashboard/subscription"
                className="flex items-center gap-3 rounded-2xl border border-indigo/8 bg-cream/35 px-3.5 py-3 transition-colors hover:bg-cream/70"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo/10 bg-white text-indigo">
                  <CreditCard className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-xs font-bold text-charcoal">Listing slots</p>
                  <p className="text-[10px] font-semibold text-charcoal/45 tabular-nums">
                    {quota
                      ? quota.unlimited
                        ? `${quota.used} used · unlimited plan`
                        : `${quota.remaining} of ${quota.quota} remaining`
                      : "Check plans & billing"}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-charcoal/30" />
              </Link>

              <Link
                href="/dealer/dashboard/drafts"
                className="flex items-center gap-3 rounded-2xl border border-indigo/8 bg-cream/35 px-3.5 py-3 transition-colors hover:bg-cream/70"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo/10 bg-white text-indigo">
                  <FolderKanban className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-xs font-bold text-charcoal">Drafts desk</p>
                  <p className="text-[10px] font-semibold text-charcoal/45">
                    Unfinished properties & projects
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-charcoal/30" />
              </Link>
            </div>
          </Panel>
        </motion.aside>
      </div>

      {/* Leads lane */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.35, ease: [0.2, 0, 0, 1] }}
      >
        <Panel
          title="Buyer leads"
          description="Latest messages across your listings"
          padding="none"
          actions={
            <Link
              href="/dealer/dashboard/inquiries"
              className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-indigo hover:underline"
            >
              Communications <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {recentInquiries.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <MessageSquare className="h-6 w-6 text-charcoal/25" />
              <p className="mt-3 text-sm font-bold text-charcoal/55">No leads yet</p>
              <p className="mt-1 max-w-md text-xs font-semibold text-charcoal/40">
                When buyers inquire on your live listings, conversations appear here first.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-indigo/5">
              {recentInquiries.map((inq) => (
                <li key={`${inq.propId}-${inq.id ?? inq.date}-${inq.email}`}>
                  <Link
                    href="/dealer/dashboard/inquiries"
                    className="flex items-start gap-3.5 px-5 py-4 transition-colors hover:bg-indigo/[0.03]"
                  >
                    <Avatar name={inq.name} size="md" shape="rounded" tone="indigo" />
                    <div className="min-w-0 flex-1 text-left">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-xs font-bold text-charcoal">{inq.name}</p>
                        <p className="shrink-0 text-[10px] font-semibold text-charcoal/35 tabular-nums">
                          {inq.date}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-charcoal/45">
                        Re: {inq.propertyTitle}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs font-semibold text-charcoal/65">
                        {inq.message}
                      </p>
                    </div>
                    {(!inq.status || inq.status === "new") && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-terracotta" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </motion.div>
    </DashboardPage>
  );
}

export default DealerDashboardHome;
