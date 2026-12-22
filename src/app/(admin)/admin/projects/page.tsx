"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { projectService } from "@/services";
import type { Project } from "@/types";
import { CheckSquare } from "@/lib/icons/lucide";
import {
  CustomSelect,
  DashboardPageHeader,
  SearchInput,
  ConfirmDialog,
  Alert,
  FormField,
  TextArea,
  EmptyState,
  Button,
  GlobalLoading,
  PageLoader,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { AdminInventoryLaneTabs } from "@/features/admin/components/AdminInventoryLaneTabs";
import { AdminProjectCard } from "@/features/admin/components/AdminProjectCard";
import {
  adminProjectMatchesLane,
  countAdminByLane,
  parseAdminInventoryLane,
  type AdminInventoryLane,
} from "@/features/admin/lib/admin-inventory-lanes";
import { useInvalidateMarketplace, useActiveCities } from "@/hooks";
import { ROUTES } from "@/constants/routes";

export default function AdminProjectsPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading projects…" />}>
      <AdminProjectsContent />
    </React.Suspense>
  );
}

function AdminProjectsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { addLog, userEmail } = useApp();
  const { invalidateProjects } = useInvalidateMarketplace();
  const { cityOptionsWithAllCities: cityOptions } = useActiveCities();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("All");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);
  const [pendingReject, setPendingReject] = useState<{ id: string; title: string } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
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
      const page = await projectService.listPage({ limit: 100, offset: 0 });
      setProjects(page.items.filter((p) => p.status !== "Draft"));
    } catch (err) {
      handleClientError(err, { fallback: "Unable to load projects" });
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const laneCounts = useMemo(() => countAdminByLane(projects, "project"), [projects]);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (!adminProjectMatchesLane(p.status, lane)) return false;
      const matchSearch =
        !search ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.contactName.toLowerCase().includes(search.toLowerCase());
      const matchCity = cityFilter === "All" || p.city === cityFilter;
      return matchSearch && matchCity;
    });
  }, [projects, lane, search, cityFilter]);

  const laneCopy =
    lane === "active"
      ? "Live developments — plus sold project history."
      : "Awaiting approval or returned with a rejection reason.";

  const handleStatusChange = async (
    id: string,
    title: string,
    status: Project["status"],
    reason?: string
  ) => {
    if (status === "Rejected") {
      const trimmed = reason?.trim() ?? "";
      if (!trimmed) {
        setError("A rejection reason is required.");
        return;
      }
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await projectService.update(id, {
        status,
        ...(status === "Rejected"
          ? { rejectionReason: reason!.trim() }
          : status === "Active" || status === "Pending Review"
            ? { rejectionReason: null }
            : {}),
      });
      setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
      addLog({
        action: `Project Status → ${status}`,
        performedBy: userEmail,
        role: "Admin",
        target: title,
      });
      void invalidateProjects();
      setPendingReject(null);
      setRejectReason("");
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update status" });
    } finally {
      setBusy(false);
    }
  };

  const toggleFeatured = async (project: Project) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await projectService.update(project.id, { featured: !project.featured });
      setProjects((prev) => prev.map((p) => (p.id === project.id ? updated : p)));
      addLog({
        action: updated.featured ? "Project Featured" : "Project Unfeatured",
        performedBy: userEmail,
        role: "Admin",
        target: project.title,
      });
      void invalidateProjects();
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
      await projectService.remove(pendingDelete.id);
      setProjects((prev) => prev.filter((p) => p.id !== pendingDelete.id));
      addLog({
        action: "Project Deleted",
        performedBy: userEmail,
        role: "Admin",
        target: pendingDelete.title,
      });
      setPendingDelete(null);
      void invalidateProjects();
    } catch (err) {
      handleClientError(err, { fallback: "Unable to delete project" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="Inventory"
        title="Projects"
        description="Manage developments across Active and For Review."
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
            placeholder="Search title or contact…"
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
        <GlobalLoading label="Loading projects…" />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={lane === "review" ? "Nothing for review" : "No active projects"}
          description={
            lane === "review"
              ? "Pending and rejected projects will show up in this lane."
              : "Active and sold projects appear here."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((row) => (
            <AdminProjectCard
              key={row.id}
              project={row}
              busy={busy}
              onApprove={() => void handleStatusChange(row.id, row.title, "Active")}
              onSendToReview={() =>
                void handleStatusChange(row.id, row.title, "Pending Review")
              }
              onToggleFeatured={() => void toggleFeatured(row)}
              onStatusChange={(status) => {
                if (status === "Rejected") {
                  setRejectReason("");
                  setPendingReject({ id: row.id, title: row.title });
                  return;
                }
                void handleStatusChange(row.id, row.title, status);
              }}
              onReject={() => {
                setRejectReason("");
                setPendingReject({ id: row.id, title: row.title });
              }}
              onDelete={() => setPendingDelete({ id: row.id, title: row.title })}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete project?"
        description={
          pendingDelete
            ? `Delete “${pendingDelete.title}”? This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
        loading={busy}
      />

      <ConfirmDialog
        open={Boolean(pendingReject)}
        onClose={() => {
          setPendingReject(null);
          setRejectReason("");
        }}
        onConfirm={() => {
          if (!pendingReject) return;
          void handleStatusChange(
            pendingReject.id,
            pendingReject.title,
            "Rejected",
            rejectReason
          );
        }}
        title="Reject project?"
        description="Dealers will see this reason on their dashboard."
        confirmLabel="Reject"
        tone="danger"
        loading={busy}
      >
        <FormField label="Rejection reason" required>
          <TextArea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            placeholder="Incomplete pricing / missing photos / …"
          />
        </FormField>
      </ConfirmDialog>
    </DashboardPage>
  );
}
