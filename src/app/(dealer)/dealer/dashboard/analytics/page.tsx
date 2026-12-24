"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import Link from "next/link";
import { platformService } from "@/services";
import type { DealerAnalytics } from "@/types";
import {
  Building2,
  Calendar,
  CheckCircle,
  Filter,
  MessageSquare,
  RefreshCw,
} from "@/lib/icons/lucide";
import {
  Badge,
  Button,
  CityDonutChart,
  CustomSelect,
  ErrorState,
  KpiGrid,
  MonthlyTrendChart,
  Panel,
  StatCard,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { DealerAnalyticsSkeleton } from "@/features/dealer/components/DealerAnalyticsSkeleton";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/cn";
import { formatIndianCurrency } from "@/lib/format";

type AnalyticsLane = "overview" | "trends" | "listings";

const LANES: Array<{ id: AnalyticsLane; label: string; description: string }> = [
  { id: "overview", label: "Overview", description: "KPIs & top performers" },
  { id: "trends", label: "Trends", description: "Monthly & city mix" },
  { id: "listings", label: "Listings", description: "Filter by type & status" },
];

export default function DealerAnalyticsPage() {
  const [data, setData] = useState<DealerAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [lane, setLane] = useState<AnalyticsLane>("overview");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const analytics = await platformService.getDealerAnalytics();
      setData(analytics);
    } catch (err) {
      handleClientError(err, { fallback: "Failed to load analytics" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredListings = useMemo(() => {
    if (!data) return [];
    return data.listings.filter((p) => {
      if (categoryFilter !== "all" && p.type !== categoryFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      return true;
    });
  }, [data, categoryFilter, statusFilter]);

  const filtersActive = categoryFilter !== "all" || statusFilter !== "all";

  const kpis = useMemo(() => {
    if (!data) return null;
    if (!filtersActive) {
      return {
        total: data.listingsTotal,
        active: data.listingsActive,
        inquiries: data.inquiriesTotal,
        visits: data.visitsTotal,
        inventoryValue: data.inventoryValueSum,
      };
    }
    return {
      total: filteredListings.length,
      active: filteredListings.filter((p) => p.status === "Active").length,
      inquiries: filteredListings.reduce((sum, p) => sum + p.inquiryCount, 0),
      visits: null as number | null,
      inventoryValue: filteredListings.reduce((sum, p) => sum + (p.price || 0), 0),
    };
  }, [data, filteredListings, filtersActive]);

  const cityBreakdown = useMemo(() => {
    const total = filteredListings.length || 1;
    const cityMap = new Map<string, number>();
    for (const p of filteredListings) {
      cityMap.set(p.city, (cityMap.get(p.city) ?? 0) + 1);
    }
    return [...cityMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        count,
        percent: Math.round((count / total) * 100),
      }));
  }, [filteredListings]);

  const categoryOptions = useMemo(() => {
    if (!data) return [{ label: "All types", value: "all" }];
    const set = new Set(data.listings.map((p) => p.type));
    return [
      { label: "All types", value: "all" },
      ...Array.from(set).map((cat) => ({ label: cat, value: cat })),
    ];
  }, [data]);

  const topListings = useMemo(() => {
    return [...filteredListings]
      .sort((a, b) => b.inquiryCount - a.inquiryCount)
      .slice(0, 6);
  }, [filteredListings]);

  const rankedListings = useMemo(() => {
    return [...filteredListings].sort((a, b) => b.inquiryCount - a.inquiryCount);
  }, [filteredListings]);

  if (loading && !data) {
    return <DealerAnalyticsSkeleton />;
  }

  if (error || !data || !kpis) {
    return (
      <DashboardPage>
        <ErrorState
          title="Analytics unavailable"
          message={error ?? "No analytics data returned."}
          onRetry={() => void load()}
        />
      </DashboardPage>
    );
  }

  return (
    <DashboardPage className="space-y-6 text-charcoal">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-sand/40 px-5 py-6 shadow-[0_18px_40px_-28px_rgba(28,36,64,0.4)] sm:px-8 sm:py-7">
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-terracotta">
              Workspace insights
            </p>
            <h1 className="mt-2 font-serif text-2xl font-black tracking-tight text-indigo text-balance sm:text-3xl">
              Analytics
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              Track listing performance, inquiry volume, and visit demand across your inventory.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={ROUTES.dealerInquiries}>
              <Button type="button" variant="outline" size="md">
                <MessageSquare className="h-4 w-4" />
                Open leads
              </Button>
            </Link>
            <Button type="button" variant="ghost" size="md" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>
      </section>

      <div
        className="grid grid-cols-3 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Analytics sections"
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
                  : "text-charcoal/60 hover:bg-cream/80 hover:text-charcoal"
              )}
            >
              <p className="text-[11px] font-black uppercase tracking-wider">{item.label}</p>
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

      {(lane === "overview" || lane === "listings") && (
        <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-charcoal/45">
            <Filter className="h-3.5 w-3.5 text-indigo" />
            <span className="text-[10px] font-black uppercase tracking-wider">
              {filtersActive ? "Filters on" : "All inventory"}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <CustomSelect
              options={categoryOptions}
              value={categoryFilter}
              onChange={setCategoryFilter}
              accent="indigo"
              buttonClassName="bg-sand/30 border border-indigo/10 text-[10px] font-black uppercase tracking-wider px-4 py-2.5 rounded-xl text-charcoal"
            />
            <CustomSelect
              options={[
                { label: "All statuses", value: "all" },
                { label: "Active", value: "Active" },
                { label: "Pending Review", value: "Pending Review" },
                { label: "Draft", value: "Draft" },
                { label: "Rejected", value: "Rejected" },
                { label: "Sold", value: "Sold" },
                { label: "Rented", value: "Rented" },
              ]}
              value={statusFilter}
              onChange={setStatusFilter}
              accent="indigo"
              buttonClassName="bg-sand/30 border border-indigo/10 text-[10px] font-black uppercase tracking-wider px-4 py-2.5 rounded-xl text-charcoal"
            />
            {filtersActive ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCategoryFilter("all");
                  setStatusFilter("all");
                }}
              >
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      )}

      {lane === "overview" ? (
        <div className="space-y-6">
          <KpiGrid>
            <StatCard
              label="Your listings"
              value={kpis.total}
              hint={filtersActive ? "Matching filters" : "All properties"}
              tone="indigo"
              icon={<Building2 className="h-4 w-4" />}
            />
            <StatCard
              label="Active live"
              value={kpis.active}
              hint="Status = Active"
              tone="success"
              icon={<CheckCircle className="h-4 w-4" />}
            />
            <StatCard
              label="Inquiries"
              value={kpis.inquiries}
              hint={filtersActive ? "On filtered listings" : "All property inquiries"}
              tone="terracotta"
              icon={<MessageSquare className="h-4 w-4" />}
            />
            <StatCard
              label="Site visits"
              value={kpis.visits ?? "—"}
              hint={
                filtersActive
                  ? "Clear filters for visit totals"
                  : `${data.visitsPending} pending · ${data.visitsConfirmed} confirmed`
              }
              tone="warning"
              icon={<Calendar className="h-4 w-4" />}
            />
          </KpiGrid>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[1.35rem] border border-indigo/10 bg-white px-5 py-4 shadow-sm">
              <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
                Inventory value
              </p>
              <p className="mt-1 font-serif text-2xl font-black text-indigo tabular-nums">
                {formatIndianCurrency(kpis.inventoryValue, "sell")}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-charcoal/45">
                Sum of listed prices{filtersActive ? " (filtered)" : ""}
              </p>
            </div>
            <div className="rounded-[1.35rem] border border-indigo/10 bg-white px-5 py-4 shadow-sm">
              <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
                Pipeline
              </p>
              <p className="mt-1 font-serif text-2xl font-black text-indigo tabular-nums">
                {data.listingsPending + data.listingsDraft}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-charcoal/45">
                {data.listingsPending} under review · {data.listingsDraft} drafts
              </p>
            </div>
          </div>

          <Panel title="Top sourced listings" description="Ranked by buyer inquiries" padding="none">
            {topListings.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs font-semibold text-charcoal/40">
                No listings match these filters yet.
              </div>
            ) : (
              <ul className="divide-y divide-indigo/5">
                {topListings.map((p, index) => (
                  <li key={p.id}>
                    <Link
                      href={`/property/${p.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-indigo/[0.03]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo/5 text-[11px] font-black tabular-nums text-indigo">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-charcoal">{p.title}</p>
                          <p className="text-[10px] font-semibold text-charcoal/40">
                            {p.city} · {p.type} · {p.status}
                          </p>
                        </div>
                      </div>
                      <Badge tone="primary" size="sm">
                        {p.inquiryCount} inquiries
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      ) : null}

      {lane === "trends" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Panel
            className="lg:col-span-8"
            title="Monthly enquiry trends"
            description="Last 6 months from your property inquiries"
          >
            <MonthlyTrendChart data={data.monthlyInquiries} height={260} />
          </Panel>
          <Panel
            className="lg:col-span-4"
            title="City mix"
            description="Listings by market hub"
          >
            <CityDonutChart data={cityBreakdown} height={200} />
          </Panel>
        </div>
      ) : null}

      {lane === "listings" ? (
        <Panel
          title="Listing performance"
          description={`${rankedListings.length} listing${rankedListings.length === 1 ? "" : "s"} in view`}
          padding="none"
        >
          {rankedListings.length === 0 ? (
            <div className="px-5 py-12 text-center text-xs font-semibold text-charcoal/40">
              No listings match these filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-indigo/8 text-[10px] font-black uppercase tracking-wider text-charcoal/40">
                    <th className="px-5 py-3 font-black">Listing</th>
                    <th className="px-3 py-3 font-black">Type</th>
                    <th className="px-3 py-3 font-black">Status</th>
                    <th className="px-3 py-3 font-black text-right">Price</th>
                    <th className="px-5 py-3 font-black text-right">Inquiries</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo/5">
                  {rankedListings.map((p) => (
                    <tr key={p.id} className="hover:bg-indigo/[0.02]">
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-bold text-charcoal">{p.title}</p>
                        <p className="text-[10px] font-semibold text-charcoal/40">{p.city}</p>
                      </td>
                      <td className="px-3 py-3.5 text-xs font-semibold text-charcoal/65">
                        {p.type}
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge
                          size="sm"
                          tone={
                            p.status === "Active"
                              ? "success"
                              : p.status === "Rejected"
                                ? "danger"
                                : "neutral"
                          }
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-3.5 text-right text-xs font-bold tabular-nums text-charcoal">
                        {formatIndianCurrency(p.price, "sell")}
                      </td>
                      <td className="px-5 py-3.5 text-right text-sm font-black tabular-nums text-indigo">
                        {p.inquiryCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : null}
    </DashboardPage>
  );
}
