"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { findMyServiceProfile } from "@/features/services";
import { servicePlatformService } from "@/services";
import type { ServiceBooking, ServiceBookingStatus } from "@/types";
import { Alert, Badge, Button, Panel } from "@/components/ui";
import {
  Calendar,
  CheckCircle2,
  Phone,
  User,
} from "@/lib/icons/lucide";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { cn } from "@/lib/cn";

const FILTERS: { id: "all" | ServiceBookingStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

function statusTone(
  status: ServiceBookingStatus
): "success" | "warning" | "danger" | "neutral" {
  if (status === "confirmed" || status === "completed") return "success";
  if (status === "pending") return "warning";
  if (status === "cancelled") return "danger";
  return "neutral";
}

export default function ServiceManageBookingsPage() {
  const { directoryProfiles, userProfile, userEmail } = useApp();

  const profile = useMemo(
    () => findMyServiceProfile(directoryProfiles, userProfile?.id, userEmail),
    [directoryProfiles, userProfile?.id, userEmail]
  );

  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [filter, setFilter] = useState<"all" | ServiceBookingStatus>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const res = await servicePlatformService.listOwnerBookings(profile.id);
        if (!cancelled) setBookings(res.items);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load bookings");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile]);

  const filtered = useMemo(() => {
    if (filter === "all") return bookings;
    return bookings.filter((b) => b.status === filter);
  }, [bookings, filter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: bookings.length };
    for (const f of FILTERS) {
      if (f.id === "all") continue;
      map[f.id] = bookings.filter((b) => b.status === f.id).length;
    }
    return map;
  }, [bookings]);

  const updateStatus = async (id: string, status: ServiceBookingStatus) => {
    setBusyId(id);
    setError(null);
    try {
      const updated = await servicePlatformService.updateBooking(id, { status });
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
      setNotice(
        status === "confirmed"
          ? "Booking confirmed."
          : status === "cancelled"
            ? "Booking declined."
            : status === "completed"
              ? "Marked completed."
              : "Booking updated."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update booking");
    } finally {
      setBusyId(null);
    }
  };

  if (!profile) return null;

  return (
    <DashboardPage className="space-y-6 py-6 pb-12 md:py-8">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-terracotta">
          Customer requests
        </p>
        <h1 className="mt-1 font-serif text-3xl font-black text-indigo">Bookings</h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold text-charcoal/60">
          Service requests customers submitted on your public profile.
        </p>
      </div>

      {notice ? (
        <Alert
          variant="success"
          title="Updated"
          description={notice}
          onDismiss={() => setNotice(null)}
        />
      ) : null}
      {error ? (
        <Alert
          variant="danger"
          title="Error"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Pending", value: counts.pending ?? 0, tone: "text-amber-700" },
          { label: "Confirmed", value: counts.confirmed ?? 0, tone: "text-emerald-700" },
          { label: "Completed", value: counts.completed ?? 0, tone: "text-indigo" },
          { label: "Total", value: counts.all ?? 0, tone: "text-charcoal" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-[1.25rem] border border-indigo/10 bg-white px-4 py-3 shadow-sm"
          >
            <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
              {stat.label}
            </p>
            <p className={cn("mt-1 font-serif text-2xl font-black", stat.tone)}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div
        className="flex flex-wrap gap-1.5 rounded-[1.25rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Filter bookings"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-xl px-3 py-2 text-xs font-bold transition-colors",
                active
                  ? "bg-terracotta text-white shadow-sm"
                  : "text-charcoal/55 hover:bg-cream hover:text-charcoal"
              )}
            >
              {f.label}
              <span className={cn("ml-1.5", active ? "text-white/70" : "text-charcoal/35")}>
                {counts[f.id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      <Panel
        title="Booking requests"
        description={
          loading
            ? "Loading…"
            : filtered.length === 0
              ? "No bookings in this filter."
              : `${filtered.length} request${filtered.length === 1 ? "" : "s"}`
        }
        rounded="3xl"
        padding="lg"
      >
        {loading ? (
          <p className="text-sm font-semibold text-charcoal/45">Fetching customer bookings…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sand bg-sand/20 px-4 py-10 text-center">
            <Calendar className="mx-auto h-8 w-8 text-charcoal/25" />
            <p className="mt-3 text-sm font-bold text-charcoal/55">No customer bookings yet</p>
            <p className="mt-1 text-xs font-semibold text-charcoal/40">
              When customers book a service on your public profile, they appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-sand bg-cream/40 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-charcoal">
                      {new Date(b.preferredAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                    <Badge tone={statusTone(b.status)} size="sm">
                      {b.status}
                    </Badge>
                  </div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal/60">
                    <Phone className="h-3.5 w-3.5" />
                    {b.contactPhone || "No phone"}
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal/45">
                    <User className="h-3.5 w-3.5" />
                    Customer request · booked{" "}
                    {new Date(b.createdAt).toLocaleDateString("en-IN")}
                  </p>
                  {b.message ? (
                    <p className="text-xs font-semibold leading-relaxed text-charcoal/70">
                      {b.message}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {b.status === "pending" ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === b.id}
                        onClick={() => void updateStatus(b.id, "confirmed")}
                      >
                        Confirm
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === b.id}
                        onClick={() => void updateStatus(b.id, "cancelled")}
                      >
                        Decline
                      </Button>
                    </>
                  ) : null}
                  {b.status === "confirmed" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === b.id}
                      onClick={() => void updateStatus(b.id, "completed")}
                    >
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                      Complete
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </DashboardPage>
  );
}
