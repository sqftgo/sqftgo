"use client";

import React, { useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { isAgentOrConsultantCategory } from "@/features/dealers";
import { Users, Building2, MessageSquare, Printer } from "@/lib/icons/lucide";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DashboardPageHeader,
  StatCard,
  KpiGrid,
  Avatar,
  Panel,
  Button,
  CityDonutChart,
  MonthlyTrendChart,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { cn } from "@/lib/cn";

const TYPE_COLORS = [
  "#1b3864",
  "#c95b3c",
  "#2f6b4f",
  "#7a5c2e",
  "#4a6fa5",
  "#8b4513",
  "#467e54",
  "#dfab34",
];

type ReportLane = "overview" | "listings" | "enquiries";

const LANES: Array<{ id: ReportLane; label: string; description: string }> = [
  { id: "overview", label: "Overview", description: "KPIs & trends" },
  { id: "listings", label: "Listings", description: "Type & city mix" },
  { id: "enquiries", label: "Enquiries", description: "Recent activity" },
];

function TypeBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: { name: string; count: number } }[];
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-xl border border-indigo/10 bg-white px-3 py-2 shadow-lg shadow-indigo/10">
      <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
        {row.name}
      </p>
      <p className="mt-0.5 font-serif text-sm font-black text-indigo">
        {row.count} {row.count === 1 ? "listing" : "listings"}
      </p>
    </div>
  );
}

export default function AdminReportsPage() {
  const { properties, adminUsers, inquiries, enquiries, directoryProfiles } = useApp();
  const [lane, setLane] = useState<ReportLane>("overview");

  const reportProperties = useMemo(
    () => properties.filter((p) => p.status !== "Draft"),
    [properties]
  );
  const totalInquiries = Object.values(inquiries).reduce((a, b) => a + b.length, 0);
  const totalEnquiries = enquiries.length;
  const activeProperties = reportProperties.filter((p) => p.status === "Active").length;
  const totalDealers = directoryProfiles.filter((p) =>
    isAgentOrConsultantCategory(p.category)
  ).length;
  const totalUsers = adminUsers.filter((u) => u.role === "user").length;

  const cityShare = useMemo(() => {
    const counts = reportProperties.reduce((acc: Record<string, number>, p) => {
      acc[p.city] = (acc[p.city] || 0) + 1;
      return acc;
    }, {});
    const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        percent: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }, [reportProperties]);

  const typeBars = useMemo(() => {
    const counts = reportProperties.reduce((acc: Record<string, number>, p) => {
      acc[p.type] = (acc[p.type] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [reportProperties]);

  const monthlyEnquiries = useMemo(() => {
    const buckets = new Map<string, number>();
    const bump = (raw: string | undefined) => {
      if (!raw) return;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    };

    for (const enq of enquiries) bump(enq.date);
    for (const rows of Object.values(inquiries)) {
      for (const row of rows) bump(row.date);
    }

    const now = new Date();
    const months: { month: string; count: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      months.push({ month: key, count: buckets.get(key) ?? 0 });
    }
    return months;
  }, [enquiries, inquiries]);

  const generatedAt = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <DashboardPage className="space-y-6">
      <div className="print:hidden">
        <DashboardPageHeader
          eyebrow="Workspace"
          title="Reports"
          description={`Platform summary · Generated ${generatedAt}`}
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={() => window.print()}
              className="gap-2"
            >
              <Printer className="h-4 w-4" /> Print PDF
            </Button>
          }
        />
      </div>

      <div
        className="grid grid-cols-3 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm print:hidden"
        role="tablist"
        aria-label="Report sections"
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
                  ? "bg-terracotta text-white shadow-md shadow-terracotta/20"
                  : "text-charcoal/60 hover:bg-cream/80 hover:text-charcoal"
              )}
            >
              <span className="text-[11px] font-black uppercase tracking-wider">
                {item.label}
              </span>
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

      <div className="space-y-6 print-report">
        <div className="mb-6 hidden border-b border-charcoal/20 pb-4 print:block">
          <p className="font-logo text-lg text-indigo">SqftGo</p>
          <h1 className="mt-1 font-serif text-2xl font-black text-charcoal">
            Platform Report
          </h1>
          <p className="mt-1 text-xs font-semibold text-charcoal/50">
            Generated {generatedAt}
          </p>
        </div>

        <div className={cn(lane !== "overview" && "hidden print:block")}>
            <KpiGrid>
              <StatCard
                label="Total Users"
                value={totalUsers}
                icon={<Users className="h-4 w-4 text-indigo" />}
                tone="indigo"
              />
              <StatCard
                label="Registered Dealers"
                value={totalDealers}
                icon={<Users className="h-4 w-4 text-indigo/70" />}
              />
              <StatCard
                label="Active Listings"
                value={activeProperties}
                icon={<Building2 className="h-4 w-4 text-emerald-600" />}
                tone="success"
              />
              <StatCard
                label="Total Inquiries"
                value={totalInquiries + totalEnquiries}
                icon={<MessageSquare className="h-4 w-4 text-terracotta" />}
                tone="terracotta"
              />
            </KpiGrid>

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
              <Panel
                title="Enquiry Trend"
                description="Last 6 months"
                padding="md"
                rounded="3xl"
                className="xl:col-span-2"
              >
                <MonthlyTrendChart data={monthlyEnquiries} height={240} />
              </Panel>
              <Panel
                title="Listings by City"
                description="Share of inventory"
                padding="md"
                rounded="3xl"
              >
                <CityDonutChart data={cityShare} height={180} />
              </Panel>
            </div>
        </div>

        <div className={cn(lane !== "listings" && "hidden print:block")}>
          <Panel
            title="Listings by Type"
            description="Property category breakdown"
            padding="md"
            rounded="3xl"
          >
            {typeBars.length === 0 ? (
              <p className="py-8 text-center text-xs font-semibold text-charcoal/40">
                No listing data.
              </p>
            ) : (
              <div className="h-72 w-full print:hidden">
                <ResponsiveContainer>
                  <BarChart
                    data={typeBars}
                    margin={{ top: 8, right: 8, left: -12, bottom: 48 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 6"
                      vertical={false}
                      stroke="rgba(27, 56, 100, 0.08)"
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      angle={-28}
                      textAnchor="end"
                      height={60}
                      tick={{
                        fill: "rgba(28, 25, 23, 0.45)",
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      width={36}
                      tick={{
                        fill: "rgba(28, 25, 23, 0.35)",
                        fontSize: 10,
                        fontWeight: 600,
                      }}
                    />
                    <Tooltip
                      content={<TypeBarTooltip />}
                      cursor={{ fill: "rgba(27, 56, 100, 0.04)" }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 4, 4]} maxBarSize={48}>
                      {typeBars.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={TYPE_COLORS[index % TYPE_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="hidden space-y-2 print:block">
              {typeBars.map((row) => (
                <div
                  key={row.name}
                  className="flex justify-between text-xs font-semibold"
                >
                  <span>{row.name}</span>
                  <span>{row.count}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className={cn(lane !== "enquiries" && "hidden print:block")}>
          <Panel title="Recent General Enquiries" padding="none" rounded="3xl">
            <div className="divide-y divide-indigo/5">
              {enquiries.slice(0, 8).map((enq) => (
                <div
                  key={enq.id}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-indigo/5 print:hover:bg-transparent"
                >
                  <Avatar name={enq.name} size="sm" className="print:hidden" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-charcoal">{enq.name}</p>
                    <p className="truncate text-[10px] font-semibold text-charcoal/50">
                      {(enq.message || enq.remarks || "").slice(0, 60)}
                      {(enq.message || enq.remarks || "").length > 60 ? "..." : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-[9px] font-semibold text-charcoal/40">
                    {enq.date}
                  </span>
                </div>
              ))}
              {enquiries.length === 0 && (
                <div className="p-8 text-center text-sm font-semibold text-charcoal/40">
                  No general enquiries yet.
                </div>
              )}
            </div>
          </Panel>
        </div>

        <div className="hidden border-t border-charcoal/15 pt-6 text-[10px] font-semibold text-charcoal/45 print:block">
          SqftGo Admin · Confidential platform summary · Page generated for print/PDF
        </div>
      </div>
    </DashboardPage>
  );
}
