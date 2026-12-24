"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import type { Property } from "@/types";
import { usePropertiesQuery } from "@/hooks/queries/marketplace";
import { formatIndianCurrency } from "@/lib/format";
import {
  Building2,
  CheckCircle2,
  Edit2,
  ExternalLink,
  MoreVertical,
  Plus,
  Trash2,
  XCircle,
} from "@/lib/icons/lucide";
import { motion } from "framer-motion";
import {
  Badge,
  ConfirmDialog,
  CustomSelect,
  DashboardPageHeader,
  DropdownMenu,
  EmptyState,
  ErrorState,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { DealerPropertiesSkeleton } from "@/features/dealer/components/DealerPropertiesSkeleton";
import { InventoryLaneTabs } from "@/features/dealer/components/InventoryLaneTabs";
import {
  countByLane,
  parseInventoryLane,
  propertyMatchesLane,
  type InventoryLane,
} from "@/features/dealer/lib/inventory-lanes";
import { ROUTES } from "@/constants/routes";

const TYPE_OPTIONS = [
  "All",
  "Villa",
  "Apartment",
  "Home",
  "Office Space",
  "Shop",
  "Agricultural Land",
  "Hotel",
  "Industrial Plot",
  "Commercial Space",
];

export function DealerPropertiesManager() {
  const { updateProperty, deleteProperty } = useApp();
  const myPropertiesQuery = usePropertiesQuery({ mine: true, limit: 100, offset: 0 });
  const properties = myPropertiesQuery.data?.items ?? [];
  const propertiesLoading =
    myPropertiesQuery.isPending || (myPropertiesQuery.isFetching && !myPropertiesQuery.data);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lane = parseInventoryLane(searchParams.get("lane") ?? searchParams.get("status"));

  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);

  const setLane = (next: InventoryLane) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("status");
    params.set("lane", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    // Normalize legacy ?status= into ?lane=
    const status = searchParams.get("status");
    if (status && !searchParams.get("lane")) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("status");
      params.set("lane", parseInventoryLane(status));
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [searchParams, pathname, router]);

  const laneCounts = useMemo(() => countByLane(properties, "property"), [properties]);

  const filtered = useMemo(() => {
    let props = properties.filter((p) => propertyMatchesLane(p.status, lane));
    if (typeFilter !== "All") props = props.filter((p) => p.type === typeFilter);
    if (sortBy === "price-asc") props = [...props].sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") props = [...props].sort((a, b) => b.price - a.price);
    return props;
  }, [properties, lane, typeFilter, sortBy]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteProperty(pendingDelete.id);
    setPendingDelete(null);
  };

  const handleStatusChange = async (id: string, status: Property["status"]) => {
    await updateProperty(id, { status });
  };

  const actionItemsFor = (prop: Property) => {
    const isLive = prop.status === "Active";
    return [
      {
        id: "view",
        label: isLive ? "View live page" : "Preview listing",
        href: `/property/${prop.id}`,
        target: "_blank",
        icon: ExternalLink,
      },
      {
        id: "edit",
        label: "Edit listing",
        href: `/dealer/dashboard/edit-property/${prop.id}`,
        icon: Edit2,
      },
      {
        id: "status-pending",
        label: "Submit for review",
        onClick: () => void handleStatusChange(prop.id, "Pending Review"),
        icon: CheckCircle2,
        disabled: prop.status === "Pending Review" || prop.status === "Active",
      },
      {
        id: "status-draft",
        label: "Move to draft",
        onClick: () => void handleStatusChange(prop.id, "Draft"),
        icon: XCircle,
        disabled: prop.status === "Draft" || prop.status === "Active",
      },
      {
        id: "delete",
        label: "Delete listing",
        onClick: () => setPendingDelete({ id: prop.id, title: prop.title }),
        icon: Trash2,
        variant: "danger" as const,
        dividerBefore: true,
      },
    ];
  };

  const laneCopy =
    lane === "posted"
      ? "Live, sold, and rented listings buyers can find on SqftGo."
      : lane === "draft"
        ? "Unfinished listings — finish details, then submit for review."
        : "Awaiting admin approval or returned with feedback.";

  if (propertiesLoading && !myPropertiesQuery.isError) {
    return <DealerPropertiesSkeleton />;
  }

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="Inventory"
        title="My Properties"
        description="Manage every listing across Posted, Draft, and Under Review."
        actions={
          <Link
            href={ROUTES.dealerAddProperty}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-indigo/15 transition-colors hover:bg-indigo-hover"
          >
            <Plus className="h-4 w-4" />
            Add property
          </Link>
        }
      />

      <InventoryLaneTabs value={lane} counts={laneCounts} onChange={setLane} />

      <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/70 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-semibold text-charcoal/50">{laneCopy}</p>
        <div className="flex flex-wrap gap-2">
          <CustomSelect
            options={TYPE_OPTIONS.map((t) => ({
              label: t === "All" ? "All types" : t,
              value: t,
            }))}
            value={typeFilter}
            onChange={setTypeFilter}
            accent="indigo"
            buttonClassName="bg-sand/30 border border-indigo/5 text-charcoal text-xs font-semibold px-4 py-2.5 rounded-xl"
            className="w-40"
          />
          <CustomSelect
            options={[
              { label: "Newest first", value: "newest" },
              { label: "Price: high to low", value: "price-desc" },
              { label: "Price: low to high", value: "price-asc" },
            ]}
            value={sortBy}
            onChange={setSortBy}
            accent="indigo"
            buttonClassName="bg-sand/30 border border-indigo/5 text-charcoal text-xs font-semibold px-4 py-2.5 rounded-xl"
            className="w-44"
          />
        </div>
      </div>

      {myPropertiesQuery.isError ? (
        <ErrorState
          title="Could not load your listings"
          message={
            myPropertiesQuery.error instanceof Error
              ? myPropertiesQuery.error.message
              : "We couldn't load your property listings. Please try again."
          }
          onRetry={() => void myPropertiesQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={
            lane === "posted"
              ? "No posted properties yet"
              : lane === "draft"
                ? "No draft properties"
                : "Nothing under review"
          }
          description={
            lane === "draft"
              ? "Save a listing as draft from Add Property, or move one here while you finish details."
              : "Add a property with accurate profile details to grow your inventory."
          }
          icon={<Building2 className="h-8 w-8 text-indigo/40" />}
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href={ROUTES.dealerAddProperty}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
            >
              <Plus className="h-4 w-4" />
              Add property
            </Link>
            {lane !== "draft" ? (
              <Link
                href={ROUTES.dealerDrafts}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo/15 px-4 py-2 text-xs font-black uppercase tracking-wider text-indigo"
              >
                Open drafts
              </Link>
            ) : null}
          </div>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((prop, i) => {
            const isLive = prop.status === "Active";
            return (
              <motion.article
                key={prop.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.3, ease: [0.2, 0, 0, 1] }}
                className="flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)]"
              >
                <div className="relative h-44 bg-sand/35">
                  {prop.images?.[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prop.images[0]}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-charcoal/25">
                      <Building2 className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <Badge status={prop.status} size="sm">
                      {prop.status}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-indigo/55">
                      {prop.type} ·{" "}
                      {prop.purpose === "rent" || prop.purpose === "lease"
                        ? "Rent"
                        : "Sale"}
                    </p>
                    <h3 className="mt-1 line-clamp-1 text-sm font-bold text-charcoal">
                      {prop.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-semibold text-charcoal/45">
                      {prop.locality}, {prop.city}
                    </p>
                    {prop.status === "Rejected" && prop.rejectionReason ? (
                      <p className="mt-2 line-clamp-3 rounded-xl border border-rose-500/15 bg-rose-500/5 px-2.5 py-2 text-[10px] font-semibold leading-relaxed text-rose-600">
                        Rejected: {prop.rejectionReason}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-auto flex items-end justify-between border-t border-indigo/5 pt-3">
                    <div>
                      <span className="block text-[8px] font-black uppercase tracking-wider text-charcoal/40">
                        Price
                      </span>
                      <span className="font-serif text-base font-black text-indigo tabular-nums">
                        {formatIndianCurrency(prop.price, prop.purpose)}
                      </span>
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-charcoal/40">
                      {isLive
                        ? "Live"
                        : prop.status === "Pending Review"
                          ? "Awaiting admin"
                          : prop.status === "Rejected"
                            ? "Needs changes"
                            : "Not published"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href={`/property/${prop.id}`}
                      target="_blank"
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo/8 bg-sand/25 py-2 text-center text-[10px] font-black uppercase tracking-wider text-charcoal transition-colors hover:bg-indigo/5"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {isLive ? "View live" : "Preview"}
                    </Link>
                    <DropdownMenu
                      accent="indigo"
                      align="right"
                      placement="auto"
                      className="shrink-0"
                      trigger={
                        <button
                          type="button"
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo/10 bg-indigo/5 px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-indigo transition-all hover:bg-indigo hover:text-white"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                          Manage
                        </button>
                      }
                      items={actionItemsFor(prop)}
                    />
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Delete listing?"
        description={
          pendingDelete
            ? `Delete "${pendingDelete.title}"? This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
      />
    </DashboardPage>
  );
}

export default DealerPropertiesManager;
