"use client";
import React, { useEffect, useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { isDealerCategory } from "@/features/dealers";
import { authService } from "@/services/auth";
import { kycService } from "@/services";
import { AdminKycQueue } from "@/features/kyc";
import {
  CheckCircle2,
  ExternalLink,
  MapPin,
  MoreVertical,
  Phone,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
} from "@/lib/icons/lucide";
import {
  Alert,
  Avatar,
  Badge,
  ConfirmDialog,
  DashboardPageHeader,
  DropdownMenu,
  EmptyState,
  PageLoader,
  SearchInput,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { cn } from "@/lib/cn";

type DealerLane = "directory" | "kyc";

const LANES: Array<{ id: DealerLane; label: string; description: string }> = [
  { id: "directory", label: "Directory", description: "Profiles & access" },
  { id: "kyc", label: "KYC", description: "Document reviews" },
];

function parseLane(value: string | null): DealerLane {
  return value === "kyc" ? "kyc" : "directory";
}

export default function AdminDealersPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading dealers…" />}>
      <AdminDealersContent />
    </React.Suspense>
  );
}

function AdminDealersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    directoryProfiles,
    deleteDirectoryProfile,
    updateDirectoryProfile,
    addLog,
    userEmail,
    adminUsers,
    setAdminUsers,
    refreshDirectoryProfiles,
  } = useApp();
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [kycPendingCount, setKycPendingCount] = useState(0);

  const lane = parseLane(searchParams.get("lane"));

  const setLane = (next: DealerLane) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "directory") params.delete("lane");
    else params.set("lane", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await kycService.adminList("pending");
        if (!cancelled) setKycPendingCount(res.items.length);
      } catch {
        if (!cancelled) setKycPendingCount(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lane]);

  const roleByUserId = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of adminUsers) map.set(u.id, u.role);
    return map;
  }, [adminUsers]);

  const dealers = useMemo(() => {
    return directoryProfiles.filter((p) => {
      const matchSearch =
        !search ||
        p.firmName.toLowerCase().includes(search.toLowerCase()) ||
        p.ownerName.toLowerCase().includes(search.toLowerCase());
      return isDealerCategory(p.category) && matchSearch;
    });
  }, [directoryProfiles, search]);

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    const { id, name } = pendingDelete;
    setDeleting(true);
    try {
      await deleteDirectoryProfile(id);
      addLog({ action: "Dealer Removed", performedBy: userEmail, role: "Admin", target: name });
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const setVerification = async (
    dealerId: string,
    firmName: string,
    status: "verified" | "pending" | "rejected" | "unverified"
  ) => {
    setActionError(null);
    setBusyId(dealerId);
    try {
      await updateDirectoryProfile(dealerId, { verificationStatus: status });
      addLog({
        action: `Dealer ${status}`,
        performedBy: userEmail,
        role: "Admin",
        target: firmName,
      });
      void refreshDirectoryProfiles();
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update verification" });
    } finally {
      setBusyId(null);
    }
  };

  const setDashboardAccess = async (
    dealerId: string,
    userId: string | null | undefined,
    firmName: string,
    grant: boolean
  ) => {
    if (!userId) {
      setActionError("This directory card is not linked to a user account.");
      return;
    }
    setActionError(null);
    setBusyId(dealerId);
    try {
      const updated = await authService.updateUser(userId, {
        role: grant ? "broker" : "user",
      });
      setAdminUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? { ...u, role: updated.role } : u))
      );
      if (grant) {
        await updateDirectoryProfile(dealerId, { verificationStatus: "pending" });
      }
      addLog({
        action: grant ? "Dealer Access Granted" : "Dealer Access Revoked",
        performedBy: userEmail,
        role: "Admin",
        target: firmName,
      });
      void refreshDirectoryProfiles();
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update dealer access" });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="People"
        title="Dealers"
        description="All dealer directory profiles — agents, consultants, and builders. Grant dashboard access, verify badges, and review KYC."
      />

      <div
        className="grid grid-cols-2 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Dealer sections"
      >
        {LANES.map((item) => {
          const active = lane === item.id;
          const count = item.id === "directory" ? dealers.length : kycPendingCount;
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
                  {count}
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

      {lane === "kyc" ? (
        <AdminKycQueue />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold text-charcoal/50">
              Grant access, verify badges, or remove directory cards.
            </p>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search firm or owner…"
              accent="terracotta"
              containerClassName="w-full sm:w-60 flex-none min-w-0"
            />
          </div>

          {dealers.length === 0 ? (
            <EmptyState title="No dealers found" description="No dealers match your search." />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {dealers.map((dealer) => {
                const role = dealer.userId ? roleByUserId.get(dealer.userId) : undefined;
                const hasAccess = role === "broker" || role === "admin";
                const verification = dealer.verificationStatus ?? "unverified";

                return (
                  <article
                    key={dealer.id}
                    className="flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)]"
                  >
                    <div className="flex flex-1 flex-col gap-3.5 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            name={dealer.firmName}
                            src={dealer.logoUrl}
                            size="lg"
                            shape="rounded"
                            tone="terracotta"
                            className="ring-4 ring-sand/70"
                          />
                          <div className="min-w-0">
                            <h3 className="truncate font-serif text-base font-black leading-tight text-charcoal">
                              {dealer.firmName}
                            </h3>
                            <p className="mt-0.5 text-xs font-semibold text-charcoal/45">
                              {dealer.ownerName}
                            </p>
                          </div>
                        </div>
                        <Badge tone="primary" size="sm" className="shrink-0 whitespace-nowrap">
                          {dealer.category}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={hasAccess ? "success" : "neutral"} size="sm">
                          {hasAccess ? "Dashboard access" : "No dashboard"}
                        </Badge>
                        <Badge
                          tone={
                            verification === "verified"
                              ? "success"
                              : verification === "rejected"
                                ? "danger"
                                : verification === "pending"
                                  ? "warning"
                                  : "neutral"
                          }
                          size="sm"
                        >
                          {verification}
                        </Badge>
                      </div>

                      <div className="space-y-1.5 rounded-2xl bg-sand/35 px-3 py-2.5">
                        {dealer.city ? (
                          <div className="flex items-center gap-2 text-xs font-semibold text-charcoal/70">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta/50" />
                            {dealer.city}
                          </div>
                        ) : null}
                        {dealer.mobile ? (
                          <div className="flex items-center gap-2 text-xs font-semibold text-charcoal/70">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-terracotta/50" />
                            {dealer.mobile}
                          </div>
                        ) : null}
                        {dealer.reraId ? (
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="text-xs font-bold text-emerald-700">
                              {dealer.reraId}
                            </span>
                          </div>
                        ) : null}
                      </div>

                      {dealer.description ? (
                        <p className="line-clamp-2 text-xs font-semibold leading-relaxed text-charcoal/55">
                          {dealer.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-indigo/5 bg-sand/30 px-5 py-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal/45">
                        {dealer.experience || "—"} experience
                      </span>
                      <DropdownMenu
                        accent="terracotta"
                        align="right"
                        trigger={
                          <button
                            type="button"
                            disabled={busyId === dealer.id}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-terracotta/20 bg-terracotta/5 px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-terracotta transition-all hover:bg-terracotta hover:text-white disabled:opacity-50"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                            Manage
                          </button>
                        }
                        items={[
                          {
                            id: "view-public",
                            label: "View profile page",
                            href: `/dealers/${dealer.id}`,
                            target: "_blank",
                            icon: ExternalLink,
                          },
                          {
                            id: "call",
                            label: `Call: ${dealer.mobile || "—"}`,
                            href: dealer.mobile ? `tel:${dealer.mobile}` : undefined,
                            disabled: !dealer.mobile,
                            icon: Phone,
                          },
                          {
                            id: "grant",
                            label: hasAccess
                              ? "Revoke dashboard access"
                              : "Grant dashboard access",
                            onClick: () =>
                              void setDashboardAccess(
                                dealer.id,
                                dealer.userId,
                                dealer.firmName,
                                !hasAccess
                              ),
                            icon: hasAccess ? UserX : UserCheck,
                            dividerBefore: true,
                            disabled: !dealer.userId || busyId === dealer.id,
                          },
                          {
                            id: "verify",
                            label:
                              verification === "verified"
                                ? "Remove verified badge"
                                : "Mark verified",
                            onClick: () =>
                              void setVerification(
                                dealer.id,
                                dealer.firmName,
                                verification === "verified" ? "pending" : "verified"
                              ),
                            icon: ShieldCheck,
                            disabled: busyId === dealer.id,
                          },
                          {
                            id: "delete",
                            label: "Remove dealer account",
                            onClick: () =>
                              setPendingDelete({ id: dealer.id, name: dealer.firmName }),
                            icon: Trash2,
                            variant: "danger",
                            dividerBefore: true,
                          },
                        ]}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title="Remove dealer?"
        description={
          pendingDelete
            ? `Remove dealer "${pendingDelete.name}" from the platform?`
            : undefined
        }
        confirmLabel="Remove"
        tone="danger"
        loading={deleting}
      />
    </DashboardPage>
  );
}
