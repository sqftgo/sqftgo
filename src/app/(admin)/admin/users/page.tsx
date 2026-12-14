"use client";

import React, { useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { isServiceDirectoryCategory } from "@/features/dealers";
import { authService } from "@/services";
import { useInvalidateMarketplace } from "@/hooks/queries/marketplace";
import type { AdminUser, DirectoryProfile } from "@/types";
import {
  Briefcase,
  ShieldOff,
  UserCheck,
  Users,
  Wrench,
} from "@/lib/icons/lucide";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  DashboardPageHeader,
  EmptyState,
  PageLoader,
  SearchInput,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { cn } from "@/lib/cn";

type UserLane = "users" | "providers" | "suspended";

const LANES: Array<{ id: UserLane; label: string; description: string }> = [
  { id: "users", label: "Users", description: "Buyers & listers" },
  { id: "providers", label: "Providers", description: "Service businesses" },
  { id: "suspended", label: "Suspended", description: "Blocked sign-in" },
];

function parseLane(value: string | null): UserLane {
  if (value === "providers" || value === "suspended") return value;
  return "users";
}

export default function AdminUsersPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading users…" />}>
      <AdminUsersContent />
    </React.Suspense>
  );
}

function AdminUsersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { adminUsers, directoryProfiles, addLog, userEmail, userProfile } = useApp();
  const { invalidateAdminUsers } = useInvalidateMarketplace();
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingSuspend, setPendingSuspend] = useState<AdminUser | null>(null);

  const lane = parseLane(searchParams.get("lane"));

  const setLane = (next: UserLane) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "users") params.delete("lane");
    else params.set("lane", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const serviceProfileByUserId = useMemo(() => {
    const map = new Map<string, DirectoryProfile>();
    for (const p of directoryProfiles) {
      if (!p.userId || !isServiceDirectoryCategory(p.category)) continue;
      map.set(p.userId, p);
    }
    return map;
  }, [directoryProfiles]);

  const peopleUsers = useMemo(() => {
    return adminUsers.filter((u) => u.role !== "broker" && u.role !== "admin");
  }, [adminUsers]);

  const counts = useMemo(() => {
    const users = peopleUsers.filter(
      (u) => u.status !== "suspended" && !serviceProfileByUserId.has(u.id)
    ).length;
    const providers = peopleUsers.filter(
      (u) => u.status !== "suspended" && serviceProfileByUserId.has(u.id)
    ).length;
    const suspended = peopleUsers.filter((u) => u.status === "suspended").length;
    return { users, providers, suspended };
  }, [peopleUsers, serviceProfileByUserId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return peopleUsers.filter((u) => {
      const isProvider = serviceProfileByUserId.has(u.id);
      if (lane === "users" && (u.status === "suspended" || isProvider)) return false;
      if (lane === "providers" && (u.status === "suspended" || !isProvider)) return false;
      if (lane === "suspended" && u.status !== "suspended") return false;
      if (!q) return true;
      const profile = serviceProfileByUserId.get(u.id);
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (profile?.firmName ?? "").toLowerCase().includes(q) ||
        (profile?.category ?? "").toLowerCase().includes(q)
      );
    });
  }, [peopleUsers, lane, search, serviceProfileByUserId]);

  const patchUser = async (
    user: AdminUser,
    updates: {
      status?: AdminUser["status"];
      listingStatus?: AdminUser["listingStatus"];
      grantContactCredits?: number;
      resetContactUsage?: boolean;
    },
    logAction: string
  ) => {
    setError(null);
    setBusyId(user.id);
    try {
      await authService.updateUser(user.id, updates);
      addLog({
        action: logAction,
        performedBy: userEmail,
        role: "Admin",
        target: user.email,
      });
      await invalidateAdminUsers();
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update user" });
    } finally {
      setBusyId(null);
    }
  };

  const confirmSuspend = async () => {
    if (!pendingSuspend) return;
    const nextStatus = pendingSuspend.status === "suspended" ? "active" : "suspended";
    const action =
      nextStatus === "suspended"
        ? `Suspended user ${pendingSuspend.email}`
        : `Reactivated user ${pendingSuspend.email}`;
    await patchUser(pendingSuspend, { status: nextStatus }, action);
    setPendingSuspend(null);
  };

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="People"
        title="Users"
        description="Normal accounts and service-provider logins. Dealer dashboards live under Dealers."
      />

      <div
        className="grid grid-cols-3 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="User categories"
      >
        {LANES.map((item) => {
          const active = lane === item.id;
          const count = counts[item.id];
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

      {error ? (
        <Alert
          variant="danger"
          title="Update failed"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-semibold text-charcoal/50">
          {filtered.length} account{filtered.length === 1 ? "" : "s"} in this lane
        </p>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search name, email, firm…"
          accent="terracotta"
          containerClassName="w-full sm:w-64 flex-none min-w-0"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No users found"
          description="Try another lane or search."
          icon={<Users className="h-14 w-14 text-charcoal/25" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filtered.map((user) => {
            const isSelf = user.id === userProfile?.id;
            const busy = busyId === user.id;
            const serviceProfile = serviceProfileByUserId.get(user.id);
            const isProvider = Boolean(serviceProfile);

            return (
              <article
                key={user.id}
                className="flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)]"
              >
                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div className="flex items-start gap-4">
                    <Avatar
                      name={serviceProfile?.firmName || user.name}
                      src={serviceProfile?.logoUrl}
                      size="lg"
                      tone={isProvider ? "terracotta" : "indigo"}
                      className="shrink-0 ring-4 ring-sand/60"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-serif text-lg font-black text-charcoal">
                          {serviceProfile?.firmName || user.name}
                        </h3>
                        <Badge
                          tone={user.status === "active" ? "success" : "danger"}
                          size="sm"
                        >
                          {user.status}
                        </Badge>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-charcoal/55">
                        {user.email}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <Badge tone={isProvider ? "primary" : "neutral"} size="sm">
                          {isProvider ? "Service provider" : "User"}
                        </Badge>
                        {isProvider && serviceProfile?.category ? (
                          <Badge tone="info" size="sm">
                            {serviceProfile.category}
                          </Badge>
                        ) : null}
                        {!isProvider ? (
                          <Badge
                            tone={
                              user.listingStatus === "approved"
                                ? "success"
                                : user.listingStatus === "pending"
                                  ? "warning"
                                  : user.listingStatus === "rejected"
                                    ? "danger"
                                    : "info"
                            }
                            size="sm"
                          >
                            {user.listingStatus === "approved"
                              ? "Lister verified"
                              : user.listingStatus === "pending"
                                ? "Lister pending"
                                : user.listingStatus === "rejected"
                                  ? "Lister declined"
                                  : "Not listing"}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-2 text-[11px] font-semibold text-charcoal/40">
                        {isProvider ? (
                          <>
                            Owner {user.name}
                            {serviceProfile?.city ? ` · ${serviceProfile.city}` : ""}
                            {" · "}Joined {user.joinedDate}
                          </>
                        ) : (
                          <>
                            Joined {user.joinedDate}
                            {` · ${user.contactCreditsRemaining ?? 3} contacts left (${user.contactCreditsUsed ?? 0} used)`}
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-indigo/5 bg-sand/30 px-5 py-3">
                  {isProvider ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-charcoal/40">
                      <Wrench className="h-3 w-3" /> Services account
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-charcoal/40">
                      <Briefcase className="h-3 w-3" /> Marketplace user
                    </span>
                  )}

                  {!isProvider ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy || isSelf}
                        onClick={() =>
                          void patchUser(
                            user,
                            { grantContactCredits: 5 },
                            `Granted 5 contact credits to ${user.email}`
                          )
                        }
                      >
                        Grant +5 contacts
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy || isSelf}
                        onClick={() =>
                          void patchUser(
                            user,
                            { resetContactUsage: true },
                            `Reset contact usage for ${user.email}`
                          )
                        }
                      >
                        Reset usage
                      </Button>
                      {user.listingStatus !== "approved" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy || isSelf}
                          onClick={() =>
                            void patchUser(
                              user,
                              { listingStatus: "approved" },
                              `Verified listing access for ${user.email}`
                            )
                          }
                          className="border-emerald-500/20 text-emerald-700 hover:bg-emerald-500/10"
                        >
                          <UserCheck className="h-4 w-4" /> Verify lister
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy || isSelf}
                          onClick={() =>
                            void patchUser(
                              user,
                              { listingStatus: "rejected" },
                              `Revoked listing access for ${user.email}`
                            )
                          }
                          className="border-rose-500/20 text-rose-600 hover:bg-rose-500/10"
                        >
                          <ShieldOff className="h-4 w-4" /> Revoke listings
                        </Button>
                      )}
                    </>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy || isSelf}
                    onClick={() => setPendingSuspend(user)}
                    className={cn(
                      "ml-auto",
                      user.status === "suspended"
                        ? "border-emerald-500/20 text-emerald-700 hover:bg-emerald-500/10"
                        : "border-rose-500/20 text-rose-600 hover:bg-rose-500/10"
                    )}
                  >
                    {user.status === "suspended" ? (
                      <>
                        <UserCheck className="h-4 w-4" /> Reactivate
                      </>
                    ) : (
                      <>
                        <ShieldOff className="h-4 w-4" /> Suspend
                      </>
                    )}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingSuspend)}
        onClose={() => setPendingSuspend(null)}
        onConfirm={() => void confirmSuspend()}
        title={
          pendingSuspend?.status === "suspended" ? "Reactivate account?" : "Suspend account?"
        }
        description={
          pendingSuspend
            ? pendingSuspend.status === "suspended"
              ? `Restore access for ${pendingSuspend.email}.`
              : `Suspend ${pendingSuspend.email}. They will not be able to sign in or use protected actions.`
            : undefined
        }
        confirmLabel={pendingSuspend?.status === "suspended" ? "Reactivate" : "Suspend"}
        tone={pendingSuspend?.status === "suspended" ? "warning" : "danger"}
        loading={Boolean(busyId)}
      />
    </DashboardPage>
  );
}
