"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { platformService } from "@/services";
import type { PlatformAnalytics } from "@/types";
import {
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  Building2,
  CheckSquare,
  ChevronRight,
  Clock,
  MessageSquare,
  Shield,
  Users,
} from "@/lib/icons/lucide";
import { motion } from "framer-motion";
import {
  Alert,
  Badge,
  Button,
  ErrorState,
  GlobalLoading,
  Panel,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/constants/routes";

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function AdminDashboardPage() {
  const { properties, activityLogs, propertiesError, userName } = useApp();
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const hour = useMemo(() => new Date().getHours(), []);
  const firstName = (userName || "Admin").split(" ")[0];

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAnalytics(await platformService.getAnalytics());
    } catch (err) {
      handleClientError(err, { fallback: "Failed to load dashboard KPIs" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const recentProperties = useMemo(
    () => properties.filter((prop) => prop.status !== "Draft").slice(0, 5),
    [properties]
  );

  if (loading && !analytics) {
    return (
      <DashboardPage>
        <GlobalLoading label="Loading admin dashboard…" />
      </DashboardPage>
    );
  }

  if ((error && !analytics) || !analytics) {
    return (
      <DashboardPage>
        <ErrorState
          title="Dashboard unavailable"
          message={error ?? "No platform analytics returned."}
          onRetry={() => void load()}
        />
      </DashboardPage>
    );
  }

  const totalInquiries = analytics.propertyInquiries + analytics.generalEnquiries;
  const pendingApprovals = analytics.pendingReview;

  const attentionItems = [
    pendingApprovals > 0
      ? {
          key: "approvals",
          label: `${pendingApprovals} listing${pendingApprovals === 1 ? "" : "s"} awaiting approval`,
          href: ROUTES.adminApprovals,
          tone: "amber" as const,
        }
      : null,
    totalInquiries > 0
      ? {
          key: "inquiries",
          label: `${totalInquiries} inquiries across the platform`,
          href: ROUTES.adminReports,
          tone: "terracotta" as const,
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    href: string;
    tone: "amber" | "terracotta" | "indigo";
  }>;

  const pipeline = [
    {
      label: "Buyers",
      value: analytics.buyerUsers,
      hint: `${analytics.accounts} accounts`,
      href: "/admin/users",
      accent: "text-indigo",
    },
    {
      label: "Dealers",
      value: analytics.dealers,
      hint: `${analytics.brokerUsers} broker logins`,
      href: ROUTES.adminDealers,
      accent: "text-charcoal",
    },
    {
      label: "Live listings",
      value: analytics.activeListings,
      hint: `${analytics.propertiesTotal} total`,
      href: ROUTES.adminProperties,
      accent: "text-emerald-700",
    },
    {
      label: "Pending",
      value: pendingApprovals,
      hint: "Needs review",
      href: ROUTES.adminApprovals,
      accent: "text-amber-700",
    },
  ];

  return (
    <DashboardPage className="space-y-7">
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
              Admin workspace
            </p>
            <h1 className="mt-2 font-serif text-3xl font-black tracking-tight text-indigo text-balance sm:text-4xl">
              {greetingForHour(hour)}, {firstName}
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              Review listings, verify dealers, and keep the SqftGo marketplace healthy from one desk.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link href={ROUTES.adminApprovals}>
              <Button variant="secondary" size="md" className="shadow-md shadow-terracotta/15">
                <CheckSquare className="h-4 w-4" />
                Review queue
                {pendingApprovals > 0 ? (
                  <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-black tabular-nums">
                    {pendingApprovals}
                  </span>
                ) : null}
              </Button>
            </Link>
            <Link href={ROUTES.adminDealers}>
              <Button variant="outline" size="md">
                <Briefcase className="h-4 w-4" />
                Dealers
              </Button>
            </Link>
          </div>
        </div>
      </motion.section>

      {error ? (
        <Alert variant="warning" title="KPI refresh failed" description={error} />
      ) : null}
      {propertiesError ? (
        <Alert
          variant="danger"
          title="Property feed failed to load"
          description={propertiesError}
        />
      ) : null}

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
                "group relative px-5 py-5 transition-colors hover:bg-cream/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/30 focus-visible:ring-inset",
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
              <ArrowUpRight className="absolute right-4 top-4 h-4 w-4 text-charcoal/20 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-terracotta" />
            </Link>
          ))}
        </div>
      </motion.section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.35, ease: [0.2, 0, 0, 1] }}
          className="xl:col-span-7"
        >
          <Panel
            title="Marketplace inventory"
            description="Recent listings across the platform"
            padding="none"
            actions={
              <Link
                href={ROUTES.adminProperties}
                className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-terracotta hover:underline"
              >
                All properties <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {recentProperties.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo/10 bg-indigo/5 text-indigo">
                  <Building2 className="h-6 w-6" />
                </div>
                <p className="font-serif text-lg font-black text-indigo">No listings loaded</p>
                <p className="mt-1 max-w-sm text-xs font-semibold text-charcoal/50">
                  Properties will appear here once dealers publish inventory.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-indigo/5">
                {recentProperties.map((prop) => (
                  <li key={prop.id}>
                    <Link
                      href={ROUTES.adminProperties}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-indigo/[0.03]"
                    >
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-indigo/8 bg-sand/40">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            prop.images?.[0] ||
                            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=200&q=80"
                          }
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 text-left">
                        <p className="truncate text-sm font-bold text-charcoal">{prop.title}</p>
                        <p className="mt-0.5 truncate text-[11px] font-semibold text-charcoal/45">
                          {prop.ownerName}
                          {prop.city ? ` · ${prop.city}` : ""}
                        </p>
                      </div>
                      <Badge status={prop.status} size="sm">
                        {prop.status}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.35, ease: [0.2, 0, 0, 1] }}
          className="flex flex-col gap-5 xl:col-span-5"
        >
          <Panel
            title="Quick links"
            description="Jump into common admin work"
            padding="none"
          >
            <ul className="divide-y divide-indigo/5">
              {[
                {
                  href: ROUTES.adminApprovals,
                  label: "Approvals queue",
                  hint: "Properties & projects pending review",
                  icon: CheckSquare,
                },
                {
                  href: `${ROUTES.adminDealers}?lane=kyc`,
                  label: "Dealer KYC",
                  hint: "Document reviews on Dealers",
                  icon: Shield,
                },
                {
                  href: ROUTES.adminMessages,
                  label: "Platform messages",
                  hint: "Support and buyer threads",
                  icon: MessageSquare,
                },
                {
                  href: ROUTES.adminUsers,
                  label: "User directory",
                  hint: "Buyers, brokers, and admins",
                  icon: Users,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-indigo/[0.03]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo/10 bg-cream text-terracotta">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-charcoal">{item.label}</p>
                        <p className="text-[11px] font-semibold text-charcoal/45">{item.hint}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-charcoal/25" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Recent activity" padding="none">
            {activityLogs.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <Clock className="h-8 w-8 text-charcoal/25" />
                <p className="mt-3 text-sm font-bold text-charcoal/55">No activity yet</p>
                <p className="mt-1 max-w-md text-xs font-semibold text-charcoal/40">
                  Admin and dealer actions will show up here as the platform is used.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-indigo/5">
                {activityLogs.slice(0, 5).map((log) => (
                  <li
                    key={log.id}
                    className="flex items-start gap-3.5 px-5 py-4 transition-colors hover:bg-indigo/[0.03]"
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-terracotta/10">
                      <Clock className="h-3 w-3 text-terracotta/60" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-charcoal">{log.action}</p>
                      <p className="mt-0.5 text-[10px] font-semibold text-charcoal/40">
                        {log.performedBy} · {log.role}
                      </p>
                      <p className="mt-0.5 text-[9px] font-semibold text-charcoal/25">
                        {log.timestamp}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </motion.div>
      </div>
    </DashboardPage>
  );
}
