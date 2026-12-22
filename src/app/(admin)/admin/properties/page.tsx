"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { propertyService } from "@/services";
import type { Property } from "@/types";
import { CheckSquare } from "@/lib/icons/lucide";
import {
  CustomSelect,
  DashboardPageHeader,
  SearchInput,
  ConfirmDialog,
  Alert,
  EmptyState,
  Button,
  GlobalLoading,
  PageLoader,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { AdminInventoryLaneTabs } from "@/features/admin/components/AdminInventoryLaneTabs";
import { AdminPropertyCard } from "@/features/admin/components/AdminPropertyCard";
import {
  adminPropertyMatchesLane,
  countAdminByLane,
  parseAdminInventoryLane,
  type AdminInventoryLane,
} from "@/features/admin/lib/admin-inventory-lanes";
import { useActiveCities } from "@/hooks/useActiveCities";
import { ROUTES } from "@/constants/routes";

export default function AdminPropertiesPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading properties…" />}>
      <AdminPropertiesContent />
    </React.Suspense>
  );
}

function AdminPropertiesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { updateProperty, deleteProperty, addLog, userEmail, refreshProperties } = useApp();
  const { cityOptionsWithAllCities: cityOptions } = useActiveCities();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("All");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const lane = parseAdminInventoryLane(searchParams.get("lane"));

  const setLane = (next: AdminInventoryLane) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "active") params.delete("lane");
    else params.set("lane", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await propertyService.listPage({ limit: 100, offset: 0 });
      setProperties(page.items.filter((p) => p.status !== "Draft"));
    } catch (err) {
      handleClientError(err, { fallback: "Unable to load properties" });
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const laneCounts = useMemo(
    () => countAdminByLane(properties, "property"),
    [properties]
  );

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (!adminPropertyMatchesLane(p.status, lane)) return false;
      const matchSearch =
        !search ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.ownerName.toLowerCase().includes(search.toLowerCase());
      const matchCity = cityFilter === "All" || p.city === cityFilter;
      return matchSearch && matchCity;
    });
  }, [properties, lane, search, cityFilter]);

  const laneCopy =
    lane === "active"
      ? "Live marketplace listings — plus sold and rented history."
      : "Awaiting approval or returned with a rejection reason.";

  const handleStatusChange = async (id: string, title: string, status: Property["status"]) => {
    if (status === "Rejected") {
      setError("Use Approvals to reject a listing with a required reason.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await updateProperty(id, {
        status,
        ...(status === "Active" || status === "Pending Review"
          ? { rejectionReason: null }
          : {}),
      });
      setProperties((prev) => prev.map((p) => (p.id === id ? updated : p)));
      addLog({
        action: `Property Status → ${status}`,
        performedBy: userEmail,
        role: "Admin",
        target: title,
      });
      void refreshProperties();
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update status" });
    } finally {
      setBusy(false);
    }
  };

  const toggleFeatured = async (prop: Property) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await updateProperty(prop.id, { featured: !prop.featured });
      setProperties((prev) => prev.map((p) => (p.id === prop.id ? updated : p)));
      addLog({
        action: updated.featured ? "Property Featured" : "Property Unfeatured",
        performedBy: userEmail,
        role: "Admin",
        target: prop.title,
      });
      void refreshProperties();
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update featured flag" });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await deleteProperty(pendingDelete.id);
      setProperties((prev) => prev.filter((p) => p.id !== pendingDelete.id));
      addLog({
        action: "Property Deleted",
        performedBy: userEmail,
        role: "Admin",
        target: pendingDelete.title,
      });
      setPendingDelete(null);
      void refreshProperties();
    } catch (err) {
      handleClientError(err, { fallback: "Unable to delete property" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="Inventory"
        title="Properties"
        description="Manage marketplace listings across Active and For Review."
        actions={
          <Link href={ROUTES.adminApprovals}>
            <Button type="button" variant="outline" size="md">
              <CheckSquare className="h-4 w-4" />
              Approvals
              {laneCounts.review > 0 ? (
                <span className="ml-1 rounded-full bg-terracotta/10 px-1.5 py-0.5 text-[9px] font-black tabular-nums text-terracotta">
                  {laneCounts.review}
                </span>
              ) : null}
            </Button>
          </Link>
        }
      />

      <AdminInventoryLaneTabs value={lane} counts={laneCounts} onChange={setLane} />

      {error ? (
        <Alert
          variant="danger"
          title="Action failed"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-semibold text-charcoal/50">{laneCopy}</p>
        <div className="flex flex-wrap gap-2">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search title or owner…"
            accent="terracotta"
            containerClassName="w-full sm:w-56 flex-none min-w-0"
          />
          <CustomSelect
            options={cityOptions}
            value={cityFilter}
            onChange={setCityFilter}
            accent="terracotta"
            buttonClassName="bg-sand/35 border border-indigo/5 text-charcoal text-xs font-semibold px-4 py-2.5 rounded-xl"
            className="w-40"
          />
        </div>
      </div>

      {loading ? (
        <GlobalLoading label="Loading properties…" />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={lane === "review" ? "Nothing for review" : "No active listings"}
          description={
            lane === "review"
              ? "Pending and rejected properties will show up in this lane."
              : "Active, sold, and rented listings appear here."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((prop) => (
            <AdminPropertyCard
              key={prop.id}
              property={prop}
              busy={busy}
              onApprove={() => void handleStatusChange(prop.id, prop.title, "Active")}
              onSendToReview={() =>
                void handleStatusChange(prop.id, prop.title, "Pending Review")
              }
              onToggleFeatured={() => void toggleFeatured(prop)}
              onStatusChange={(status) =>
                void handleStatusChange(prop.id, prop.title, status)
              }
              onDelete={() => setPendingDelete({ id: prop.id, title: prop.title })}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete property?"
        description={
          pendingDelete
            ? `Delete "${pendingDelete.title}"? This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
        loading={busy}
      />
    </DashboardPage>
  );
}
