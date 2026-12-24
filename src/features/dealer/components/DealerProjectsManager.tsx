"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useInvalidateMarketplace, useProjectsQuery } from "@/hooks";
import { projectService } from "@/services";
import type { Project } from "@/types";
import {
  Badge,
  ConfirmDialog,
  DashboardPageHeader,
  EmptyState,
  ErrorState,
} from "@/components/ui";
import { DealerProjectsSkeleton } from "@/features/dealer/components/DealerProjectsSkeleton";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { Building2, Edit2, FolderKanban, Plus, Trash2 } from "@/lib/icons/lucide";
import { motion } from "framer-motion";
import { InventoryLaneTabs } from "@/features/dealer/components/InventoryLaneTabs";
import {
  countByLane,
  parseInventoryLane,
  projectMatchesLane,
  type InventoryLane,
} from "@/features/dealer/lib/inventory-lanes";
import { ROUTES } from "@/constants/routes";
import { projectPublishAccuracyErrors } from "@/lib/project-listing-accuracy";

export function DealerProjectsManager() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const lane = parseInventoryLane(searchParams.get("lane") ?? searchParams.get("status"));
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { invalidateProjects } = useInvalidateMarketplace();

  const query = useProjectsQuery({ mine: true, limit: 100, offset: 0 });
  const projects = query.data?.items ?? [];
  const loading = query.isPending || (query.isFetching && !query.data);

  const setLane = (next: InventoryLane) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("status");
    params.set("lane", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    const status = searchParams.get("status");
    if (status && !searchParams.get("lane")) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("status");
      params.set("lane", parseInventoryLane(status));
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [searchParams, pathname, router]);

  const laneCounts = useMemo(() => countByLane(projects, "project"), [projects]);

  const filtered = useMemo(
    () => projects.filter((p) => projectMatchesLane(p.status, lane)),
    [projects, lane]
  );

  const formatPrice = (p: Project) => {
    if (p.priceFrom == null && p.priceTo == null) return "Price on request";
    const fmt = (v: number) =>
      "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(v);
    if (p.priceFrom != null && p.priceTo != null) {
      return `${fmt(p.priceFrom)} – ${fmt(p.priceTo)}`;
    }
    if (p.priceFrom != null) return `From ${fmt(p.priceFrom)}`;
    return `Up to ${fmt(p.priceTo!)}`;
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    setActionError(null);
    try {
      await projectService.remove(pendingDelete.id);
      await invalidateProjects();
      setPendingDelete(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const setStatus = async (project: Project, status: "Draft" | "Pending Review") => {
    setBusyId(project.id);
    setActionError(null);
    if (status === "Pending Review") {
      const errors = projectPublishAccuracyErrors(project);
      if (errors.length > 0) {
        setActionError(errors[0]);
        setBusyId(null);
        return;
      }
    }
    try {
      await projectService.update(project.id, { status });
      await invalidateProjects();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  const laneCopy =
    lane === "posted"
      ? "Live and sold projects on your public catalog."
      : lane === "draft"
        ? "Projects still being filled in — finish inventory, pricing, and photos."
        : "Submitted for admin review or returned with feedback.";

  if (loading) return <DealerProjectsSkeleton />;
  if (query.isError) {
    return (
      <ErrorState
        title="Could not load projects"
        message={query.error instanceof Error ? query.error.message : "Try again"}
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="Inventory"
        title="My Projects"
        description="Manage developments across Posted, Draft, and Under Review."
        actions={
          <Link
            href={ROUTES.dealerAddProject}
            className="inline-flex items-center gap-2 rounded-xl bg-terracotta px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-terracotta/20 transition-colors hover:bg-terracotta-hover"
          >
            <Plus className="h-4 w-4" />
            Add project
          </Link>
        }
      />

      <InventoryLaneTabs value={lane} counts={laneCounts} onChange={setLane} />

      <p className="text-xs font-semibold text-charcoal/50">{laneCopy}</p>

      {actionError ? (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {actionError}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-8 w-8" />}
          title={
            lane === "posted"
              ? "No posted projects yet"
              : lane === "draft"
                ? "No draft projects"
                : "Nothing under review"
          }
          description="Add a project with inventory types, configurations, pricing, and photos."
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href={ROUTES.dealerAddProject}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
            >
              <Plus className="h-4 w-4" />
              Add project
            </Link>
            {lane !== "draft" ? (
              <Link
                href={`${ROUTES.dealerDrafts}?tab=project`}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-indigo"
              >
                Open drafts
              </Link>
            ) : null}
          </div>
        </EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p, i) => (
            <motion.article
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.3, ease: [0.2, 0, 0, 1] }}
              className="flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)]"
            >
              <div className="relative h-40 bg-indigo/5">
                {p.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-indigo/30">
                    <Building2 className="h-10 w-10" />
                  </div>
                )}
                <div className="absolute left-3 top-3">
                  <Badge status={p.status}>{p.status}</Badge>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div>
                  <h3 className="font-serif text-lg font-black leading-snug text-charcoal">
                    {p.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-charcoal/45">
                    {p.locality}, {p.city} · {p.ownershipRole} · {p.lifecycle}
                  </p>
                  {p.propertyTypes.length > 0 ? (
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-indigo/70">
                      {p.propertyTypes.slice(0, 3).join(" · ")}
                      {p.propertyTypes.length > 3 ? " +" : ""}
                    </p>
                  ) : null}
                </div>
                <p className="text-sm font-bold text-indigo">{formatPrice(p)}</p>
                {p.rejectionReason ? (
                  <p className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                    Rejected: {p.rejectionReason}
                  </p>
                ) : null}
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Link
                    href={`/dealer/dashboard/edit-project/${p.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo/15 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-charcoal/70 hover:bg-indigo/5"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  {p.status === "Draft" || p.status === "Rejected" ? (
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => void setStatus(p, "Pending Review")}
                      className="rounded-xl bg-indigo/10 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-indigo disabled:opacity-50"
                    >
                      Submit
                    </button>
                  ) : null}
                  {p.status === "Pending Review" || p.status === "Rejected" ? (
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => void setStatus(p, "Draft")}
                      className="rounded-xl border border-indigo/15 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-charcoal/60 disabled:opacity-50"
                    >
                      To draft
                    </button>
                  ) : null}
                  {p.status !== "Active" ? (
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => setPendingDelete({ id: p.id, title: p.title })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  ) : null}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete project?"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” will be permanently removed.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => void confirmDelete()}
        onClose={() => setPendingDelete(null)}
      />
    </DashboardPage>
  );
}

export default DealerProjectsManager;
