"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { propertyService, projectService } from "@/services";
import type { Project, Property } from "@/types";
import {
  CheckCircle2,
  XCircle,
  MapPin,
  Bed,
  Square,
  Clock,
  Building2,
  FolderKanban,
  RefreshCw,
} from "@/lib/icons/lucide";
import {
  DashboardPageHeader,
  ConfirmDialog,
  Badge,
  EmptyState,
  Button,
  Alert,
  FormField,
  TextArea,
  GlobalLoading,
  PageLoader,
  SearchInput,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { ListingPreviewModal } from "@/features/admin";
import { formatIndianCurrency } from "@/lib/format";
import { cn } from "@/lib/cn";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80";

type QueueKind = "property" | "project";
type ApprovalLane = "all" | "properties" | "projects";

type QueueItem =
  | { kind: "property"; item: Property }
  | { kind: "project"; item: Project };

const LANES: Array<{ id: ApprovalLane; label: string; description: string }> = [
  { id: "all", label: "All", description: "Full queue" },
  { id: "properties", label: "Properties", description: "Listing reviews" },
  { id: "projects", label: "Projects", description: "Project reviews" },
];

function parseLane(value: string | null): ApprovalLane {
  if (value === "properties" || value === "projects") return value;
  return "all";
}

export default function AdminApprovalsPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading approvals…" />}>
      <ApprovalsContent />
    </React.Suspense>
  );
}

function ApprovalsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lane = parseLane(searchParams.get("lane"));

  const { updateProperty, addLog, userEmail, refreshProperties, adminUsers } = useApp();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [previewProperty, setPreviewProperty] = useState<Property | null>(null);
  const [pendingReject, setPendingReject] = useState<{
    kind: QueueKind;
    id: string;
    title: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setLane = (next: ApprovalLane) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("lane");
    else params.set("lane", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setActionError(null);
    try {
      const [propsPage, projectsPage] = await Promise.all([
        propertyService.listPage({
          status: "Pending Review",
          limit: 100,
          offset: 0,
        }),
        projectService.listPage({
          status: "Pending Review",
          limit: 100,
          offset: 0,
        }),
      ]);
      setQueue([
        ...propsPage.items.map((item) => ({ kind: "property" as const, item })),
        ...projectsPage.items.map((item) => ({ kind: "project" as const, item })),
      ]);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to load approval queue" });
      setQueue([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const approve = async (kind: QueueKind, id: string, title: string) => {
    setActionError(null);
    setBusy(true);
    try {
      if (kind === "property") {
        await updateProperty(id, { status: "Active", rejectionReason: null });
        addLog({
          action: "Property Approved",
          performedBy: userEmail,
          role: "Admin",
          target: title,
        });
        void refreshProperties();
      } else {
        await projectService.update(id, { status: "Active", rejectionReason: null });
        addLog({
          action: "Project Approved",
          performedBy: userEmail,
          role: "Admin",
          target: title,
        });
      }
      setQueue((prev) => prev.filter((q) => !(q.kind === kind && q.item.id === id)));
      setPreviewProperty((prev) => (prev?.id === id ? null : prev));
    } catch (err) {
      handleClientError(err, { fallback: "Unable to approve listing" });
    } finally {
      setBusy(false);
    }
  };

  const rejectWithReason = async (
    kind: QueueKind,
    id: string,
    title: string,
    reason: string
  ) => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setActionError("A rejection reason is required.");
      return;
    }
    setActionError(null);
    setBusy(true);
    try {
      if (kind === "property") {
        await updateProperty(id, {
          status: "Rejected",
          rejectionReason: trimmed,
        });
        addLog({
          action: `Property Rejected: ${trimmed.slice(0, 120)}`,
          performedBy: userEmail,
          role: "Admin",
          target: title,
        });
        void refreshProperties();
      } else {
        await projectService.update(id, {
          status: "Rejected",
          rejectionReason: trimmed,
        });
        addLog({
          action: `Project Rejected: ${trimmed.slice(0, 120)}`,
          performedBy: userEmail,
          role: "Admin",
          target: title,
        });
      }
      setQueue((prev) => prev.filter((q) => !(q.kind === kind && q.item.id === id)));
      setPreviewProperty(null);
      setPendingReject(null);
      setRejectReason("");
    } catch (err) {
      handleClientError(err, { fallback: "Unable to reject listing" });
    } finally {
      setBusy(false);
    }
  };

  const openReject = (kind: QueueKind, id: string, title: string) => {
    setRejectReason("");
    setPendingReject({ kind, id, title });
    setPreviewProperty(null);
  };

  const confirmReject = async () => {
    if (!pendingReject) return;
    await rejectWithReason(
      pendingReject.kind,
      pendingReject.id,
      pendingReject.title,
      rejectReason
    );
  };

  const counts = useMemo(
    () => ({
      all: queue.length,
      properties: queue.filter((q) => q.kind === "property").length,
      projects: queue.filter((q) => q.kind === "project").length,
    }),
    [queue]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queue.filter((entry) => {
      if (lane === "properties" && entry.kind !== "property") return false;
      if (lane === "projects" && entry.kind !== "project") return false;
      if (!q) return true;
      if (entry.kind === "project") {
        const p = entry.item;
        return (
          p.title.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          (p.contactName ?? "").toLowerCase().includes(q)
        );
      }
      const p = entry.item;
      return (
        p.title.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        (p.locality ?? "").toLowerCase().includes(q) ||
        (p.ownerName ?? "").toLowerCase().includes(q) ||
        (p.ownerEmail ?? "").toLowerCase().includes(q)
      );
    });
  }, [queue, lane, search]);

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="Workspace"
        title="Approvals"
        description="Review pending properties and projects before they go live."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || busy}
            onClick={() => void load()}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <div
        className="grid grid-cols-3 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Approval lanes"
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
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider">
                  {item.label}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums",
                    active ? "bg-white/15 text-white" : "bg-terracotta/10 text-terracotta"
                  )}
                >
                  {counts[item.id]}
                </span>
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

      {actionError ? (
        <Alert
          variant="danger"
          title="Action failed"
          description={actionError}
          onDismiss={() => setActionError(null)}
        />
      ) : null}

      <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-semibold text-charcoal/50">
          {loading
            ? "Loading queue…"
            : `${visible.length} item${visible.length === 1 ? "" : "s"} awaiting review`}
        </p>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search title, city, submitter…"
          accent="terracotta"
          containerClassName="w-full sm:w-64 flex-none min-w-0"
        />
      </div>

      {loading ? (
        <GlobalLoading label="Fetching pending listings…" />
      ) : visible.length === 0 ? (
        <EmptyState
          title={queue.length === 0 ? "All caught up" : "Nothing in this lane"}
          description={
            queue.length === 0
              ? "No properties or projects pending review."
              : "Try another lane or clear search."
          }
          icon={<CheckCircle2 className="h-14 w-14 text-emerald-600/40" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((entry) => {
            if (entry.kind === "project") {
              const project = entry.item;
              return (
                <article
                  key={`project-${project.id}`}
                  className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)] transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(28,36,64,0.45)]"
                >
                  <div className="relative h-44 overflow-hidden bg-sand/35">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={project.images?.[0] || FALLBACK_IMG}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-charcoal/50 via-transparent to-charcoal/10" />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <Badge tone="info" size="sm" className="gap-1 bg-white/95 shadow-sm">
                        <FolderKanban className="h-3 w-3" /> Project
                      </Badge>
                      <Badge tone="warning" size="sm" className="gap-1 bg-white/95 shadow-sm">
                        <Clock className="h-3 w-3" /> Pending
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col gap-3.5 p-5">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-terracotta/70">
                        Project · Review
                      </p>
                      <h3 className="mt-1 line-clamp-2 font-serif text-lg font-black leading-snug text-charcoal">
                        {project.title}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-charcoal/50">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta/60" />
                        <span className="truncate">{project.city}</span>
                      </div>
                    </div>

                    <p className="line-clamp-2 text-[11px] font-semibold leading-relaxed text-charcoal/50">
                      {project.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-charcoal/55">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-sand/50 px-2 py-1">
                        <Building2 className="h-3 w-3 text-charcoal/35" />
                        {project.contactName || "Dealer"}
                      </span>
                    </div>

                    <div className="mt-auto flex items-center gap-2 border-t border-indigo/5 pt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => openReject("project", project.id, project.title)}
                        className="flex-1 border-rose-500/20 text-rose-600 hover:bg-rose-500/10"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void approve("project", project.id, project.title)}
                        className="flex-1 border-emerald-500/20 text-emerald-600 hover:bg-emerald-500/10"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </Button>
                    </div>
                  </div>
                </article>
              );
            }

            const prop = entry.item;
            const isClient =
              adminUsers.find(
                (u) => u.email.toLowerCase() === (prop.ownerEmail || "").toLowerCase()
              )?.role === "user";

            return (
              <article
                key={`property-${prop.id}`}
                className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)] transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(28,36,64,0.45)]"
              >
                <div className="relative h-44 overflow-hidden bg-sand/35">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={prop.images?.[0] || FALLBACK_IMG}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal/55 via-transparent to-charcoal/10" />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <Badge tone="neutral" size="sm" className="gap-1 bg-white/95 shadow-sm">
                      <Building2 className="h-3 w-3" /> Property
                    </Badge>
                    <Badge tone="warning" size="sm" className="gap-1 bg-white/95 shadow-sm">
                      <Clock className="h-3 w-3" /> Pending
                    </Badge>
                    {isClient ? (
                      <Badge tone="info" size="sm" className="bg-white/95 shadow-sm">
                        Client
                      </Badge>
                    ) : null}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="font-serif text-2xl font-black tabular-nums text-white drop-shadow-sm">
                      {formatIndianCurrency(prop.price, prop.purpose)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-3.5 p-5">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-terracotta/70">
                      {prop.type} · {prop.purpose === "rent" || prop.purpose === "lease" ? "Rent" : "Sale"}
                    </p>
                    <h3 className="mt-1 line-clamp-2 font-serif text-lg font-black leading-snug text-charcoal">
                      {prop.title}
                    </h3>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-charcoal/50">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta/60" />
                      <span className="truncate">
                        {prop.locality ? `${prop.locality}, ` : ""}
                        {prop.city}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-charcoal/55">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sand/50 px-2 py-1">
                      <Building2 className="h-3 w-3 text-charcoal/35" />
                      {prop.ownerName}
                    </span>
                    {prop.bhk ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-sand/50 px-2 py-1">
                        <Bed className="h-3 w-3 text-charcoal/35" />
                        {prop.bhk} BHK
                      </span>
                    ) : null}
                    {prop.size ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-sand/50 px-2 py-1">
                        <Square className="h-3 w-3 text-charcoal/35" />
                        {prop.size} sqft
                      </span>
                    ) : null}
                  </div>

                  {prop.reraId ? (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      RERA {prop.reraId}
                    </div>
                  ) : null}

                  <div className="mt-auto space-y-2 border-t border-indigo/5 pt-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => setPreviewProperty(prop)}
                      className="w-full justify-center font-bold text-indigo hover:bg-indigo/5"
                    >
                      Preview listing →
                    </Button>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => openReject("property", prop.id, prop.title)}
                        className="flex-1 border-rose-500/20 text-rose-600 hover:bg-rose-500/10"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void approve("property", prop.id, prop.title)}
                        className="flex-1 border-emerald-500/20 text-emerald-600 hover:bg-emerald-500/10"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ListingPreviewModal
        property={previewProperty}
        open={Boolean(previewProperty)}
        onClose={() => {
          if (!busy) setPreviewProperty(null);
        }}
        busy={busy}
        onApprove={(prop) => void approve("property", prop.id, prop.title)}
        onReject={(prop) => openReject("property", prop.id, prop.title)}
        onRejectWithReason={(prop, reason) =>
          void rejectWithReason("property", prop.id, prop.title, reason)
        }
      />

      <ConfirmDialog
        open={Boolean(pendingReject)}
        onClose={() => {
          if (!busy) {
            setPendingReject(null);
            setRejectReason("");
          }
        }}
        onConfirm={() => void confirmReject()}
        title={pendingReject?.kind === "project" ? "Reject project?" : "Reject listing?"}
        description={
          pendingReject
            ? `Mark "${pendingReject.title}" as Rejected. It is kept for revision — not deleted.`
            : undefined
        }
        confirmLabel="Reject"
        tone="danger"
        loading={busy}
      >
        <FormField label="Rejection reason" required className="mt-4 text-left">
          <TextArea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            placeholder="Explain what must be fixed before resubmitting…"
            className="resize-none"
          />
        </FormField>
      </ConfirmDialog>
    </DashboardPage>
  );
}
