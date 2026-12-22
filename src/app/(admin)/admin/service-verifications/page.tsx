"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { servicePlatformService } from "@/services";
import type { ServiceVerification } from "@/types";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DashboardPageHeader,
  EmptyState,
  FormField,
  GlobalLoading,
  PageLoader,
  TextArea,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { Building2, FileCheck, MapPin, Shield } from "@/lib/icons/lucide";
import { cn } from "@/lib/cn";

type VerifyLane = "pending" | "approved" | "rejected";

const LANES: Array<{ id: VerifyLane; label: string; description: string }> = [
  { id: "pending", label: "Pending", description: "Awaiting review" },
  { id: "approved", label: "Approved", description: "Verified badges" },
  { id: "rejected", label: "Rejected", description: "Needs resubmit" },
];

function parseLane(value: string | null): VerifyLane {
  if (value === "approved" || value === "rejected") return value;
  return "pending";
}

export default function AdminServiceVerificationsPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading verifications…" />}>
      <VerificationsContent />
    </React.Suspense>
  );
}

function VerificationsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lane = parseLane(searchParams.get("lane"));

  const [items, setItems] = useState<ServiceVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ServiceVerification | null>(null);
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });

  const setLane = (next: VerifyLane) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "pending") params.delete("lane");
    else params.set("lane", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pendingRes, approvedRes, rejectedRes] = await Promise.all([
        servicePlatformService.adminListVerifications("pending"),
        servicePlatformService.adminListVerifications("approved"),
        servicePlatformService.adminListVerifications("rejected"),
      ]);
      setCounts({
        pending: pendingRes.items.length,
        approved: approvedRes.items.length,
        rejected: rejectedRes.items.length,
      });
      const map: Record<VerifyLane, ServiceVerification[]> = {
        pending: pendingRes.items,
        approved: approvedRes.items,
        rejected: rejectedRes.items,
      };
      setItems(map[lane]);
    } catch (err) {
      handleClientError(err, { fallback: "Failed to load verification queue" });
      setError(err instanceof Error ? err.message : "Failed to load verification queue");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [lane]);

  useEffect(() => {
    void load();
  }, [load]);

  const laneCopy = useMemo(() => {
    if (lane === "pending") return "Review owner documents and approve verified badges.";
    if (lane === "approved") return "Service profiles currently carrying a verified badge.";
    return "Rejected submissions — owners can fix and resubmit.";
  }, [lane]);

  const confirm = async () => {
    if (!pending || !action) return;
    if (action === "reject" && !reason.trim()) {
      setError("Rejection reason is required");
      return;
    }
    setBusy(true);
    try {
      await servicePlatformService.adminReviewVerification(pending.id, {
        status: action === "approve" ? "approved" : "rejected",
        adminNotes: notes,
        rejectionReason: action === "reject" ? reason : undefined,
      });
      setPending(null);
      setAction(null);
      setReason("");
      setNotes("");
      await load();
    } catch (err) {
      handleClientError(err, { fallback: "Review failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardPage className="space-y-6 text-charcoal">
      <DashboardPageHeader
        eyebrow="Services"
        title="Verifications"
        description="Review service-owner documents and control verified badges on public profiles."
      />

      <div
        className="grid grid-cols-3 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Verification status"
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

      {error ? (
        <Alert
          variant="danger"
          title="Error"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      <div className="rounded-[1.35rem] border border-indigo/10 bg-white/80 px-4 py-3 shadow-sm">
        <p className="text-xs font-semibold text-charcoal/50">{laneCopy}</p>
      </div>

      {loading ? (
        <GlobalLoading label="Loading verifications…" />
      ) : items.length === 0 ? (
        <EmptyState
          title={
            lane === "pending"
              ? "Nothing pending"
              : lane === "approved"
                ? "No approved verifications"
                : "No rejected submissions"
          }
          description="Service verification requests will show up in these lanes."
          icon={<FileCheck className="h-8 w-8 text-terracotta/40" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)]"
            >
              <div className="flex flex-1 flex-col gap-3.5 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-serif text-lg font-black text-charcoal">
                        {item.firmName ?? "Service firm"}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-charcoal/55">
                        {item.ownerName} · {item.category}
                      </p>
                    </div>
                  </div>
                  <Badge
                    tone={
                      item.status === "approved"
                        ? "success"
                        : item.status === "rejected"
                          ? "danger"
                          : "warning"
                    }
                    size="sm"
                  >
                    {item.status}
                  </Badge>
                </div>

                <div className="space-y-1.5 rounded-2xl bg-sand/35 px-3.5 py-3 text-xs font-semibold text-charcoal/65">
                  {item.city ? (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta/50" />
                      {item.city}
                    </div>
                  ) : null}
                  {item.businessRegistrationId ? (
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-terracotta/50" />
                      Reg ID: {item.businessRegistrationId}
                    </div>
                  ) : null}
                  <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
                    Docs: {item.documents?.length ?? 0}
                  </p>
                </div>

                {item.ownerNotes ? (
                  <p className="text-xs font-semibold leading-relaxed text-charcoal/55">
                    {item.ownerNotes}
                  </p>
                ) : null}
                {item.status === "rejected" && item.rejectionReason ? (
                  <p className="rounded-xl border border-rose-500/15 bg-rose-500/5 px-3 py-2 text-[10px] font-semibold text-rose-600">
                    Rejected: {item.rejectionReason}
                  </p>
                ) : null}
              </div>

              {lane === "pending" ? (
                <div className="flex flex-wrap gap-2 border-t border-indigo/5 bg-sand/30 px-5 py-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setPending(item);
                      setAction("approve");
                    }}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setPending(item);
                      setAction("reject");
                    }}
                  >
                    Reject
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!pending && !!action}
        title={action === "approve" ? "Approve verification?" : "Reject verification?"}
        description={
          action === "approve"
            ? "This marks the public profile as verified."
            : "The owner can resubmit after fixing issues."
        }
        confirmLabel={action === "approve" ? "Approve" : "Reject"}
        tone={action === "reject" ? "danger" : "warning"}
        loading={busy}
        onClose={() => {
          if (busy) return;
          setPending(null);
          setAction(null);
        }}
        onConfirm={() => void confirm()}
      >
        <div className="mt-4 space-y-3">
          <FormField label="Admin notes">
            <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </FormField>
          {action === "reject" ? (
            <FormField label="Rejection reason (required)">
              <TextArea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
            </FormField>
          ) : null}
        </div>
      </ConfirmDialog>
    </DashboardPage>
  );
}
