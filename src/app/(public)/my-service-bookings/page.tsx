"use client";

import React, { useEffect, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { servicePlatformService } from "@/services";
import { ROUTES } from "@/constants/routes";
import { ClientPortalHeader } from "@/components/shared/ClientPortalHeader";
import type { ServiceBooking } from "@/types";
import { Alert, Badge, Button, EmptyState, Panel } from "@/components/ui";
import { Wrench } from "@/lib/icons/lucide";

export default function MyServiceBookingsPage() {
  const router = useRouter();
  const { isLoggedIn, sessionReady } = useApp();
  const [items, setItems] = useState<ServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionReady) return;
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent(ROUTES.myServiceBookings)}`);
      return;
    }
    void (async () => {
      setLoading(true);
      try {
        const res = await servicePlatformService.listMyBookings();
        setItems(res.items);
      } catch (err) {
        handleClientError(err, { fallback: "Unable to load bookings" });
      } finally {
        setLoading(false);
      }
    })();
  }, [sessionReady, isLoggedIn, router]);

  const cancel = async (id: string) => {
    try {
      const updated = await servicePlatformService.updateBooking(id, { status: "cancelled" });
      setItems((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      handleClientError(err, { fallback: "Unable to cancel" });
    }
  };

  if (!sessionReady || (isLoggedIn && loading && items.length === 0 && !error)) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-4">
        <p className="text-sm font-semibold text-charcoal/50">Loading bookings…</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-10 space-y-6">
      <ClientPortalHeader
        title="Service Bookings"
        description="Requests you sent to city service partners."
        actions={
          <Link href={ROUTES.services}>
            <Button variant="outline" size="sm">
              Browse services
            </Button>
          </Link>
        }
      />

      {error ? (
        <Alert variant="danger" title="Error" description={error} onDismiss={() => setError(null)} />
      ) : null}

      {loading ? (
        <p className="text-sm font-semibold text-charcoal/50">Loading…</p>
      ) : items.length === 0 ? (
        <Panel rounded="3xl" padding="lg">
          <EmptyState
            title="No service bookings yet"
            description="Browse the services directory and request a partner when you need help."
            icon={<Wrench className="w-8 h-8 text-indigo/40" />}
          >
            <Link href={ROUTES.services}>
              <Button variant="secondary">Browse services</Button>
            </Link>
          </EmptyState>
        </Panel>
      ) : (
        <div className="space-y-3">
          {items.map((b) => (
            <Panel
              key={b.id}
              rounded="2xl"
              padding="md"
              className="bg-white/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <Link
                  href={`/services/${b.directoryProfileId}`}
                  className="font-serif font-black text-lg text-charcoal hover:text-indigo"
                >
                  {b.firmName ?? "Service partner"}
                </Link>
                <p className="text-xs text-charcoal/55 font-semibold mt-1">
                  {b.city ? `${b.city} · ` : ""}
                  {new Date(b.preferredAt).toLocaleString()}
                </p>
                {b.message ? (
                  <p className="text-sm text-charcoal/70 mt-2 font-medium">{b.message}</p>
                ) : null}
                <Badge className="mt-2" tone="info">
                  {b.status}
                </Badge>
              </div>
              {b.status === "pending" ? (
                <Button type="button" size="sm" variant="outline" onClick={() => void cancel(b.id)}>
                  Cancel
                </Button>
              ) : null}
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
