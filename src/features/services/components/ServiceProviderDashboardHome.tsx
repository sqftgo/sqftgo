"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { findMyServiceProfile } from "@/features/services";
import { servicePlatformService } from "@/services";
import type { ServiceBooking, ServiceWebsitePromotion } from "@/types";
import { DashboardPage } from "@/components/layout/DashboardPage";
import {
  Alert,
  Badge,
  Button,
  Panel,
} from "@/components/ui";
import { ROUTES } from "@/constants/routes";
import { serviceProfilePath } from "@/lib/services/public-profile-path";
import { cn } from "@/lib/cn";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Crown,
  Eye,
  MapPin,
  ShieldCheck,
  User,
} from "@/lib/icons/lucide";

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function ServiceProviderDashboardHome() {
  const {
    directoryProfiles,
    userProfile,
    userEmail,
    userName,
  } = useApp();

  const myProfile = useMemo(
    () => findMyServiceProfile(directoryProfiles, userProfile?.id, userEmail),
    [directoryProfiles, userProfile?.id, userEmail]
  );

  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [verificationStatus, setVerificationStatus] = useState<string | null>(null);
  const [promo, setPromo] = useState<ServiceWebsitePromotion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [hour, setHour] = useState(12);

  useEffect(() => {
    setHour(new Date().getHours());
  }, []);

  useEffect(() => {
    if (!myProfile) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [v, b, website] = await Promise.all([
          servicePlatformService.getMyVerification(),
          servicePlatformService.listOwnerBookings(myProfile.id),
          servicePlatformService.getWebsitePromotion(),
        ]);
        if (cancelled) return;
        setVerificationStatus(v?.status ?? myProfile.verificationStatus ?? null);
        setBookings(b.items);
        setPromo(website.promotion);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load dashboard");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [myProfile]);

  const counts = useMemo(() => {
    const pending = bookings.filter((b) => b.status === "pending").length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const completed = bookings.filter((b) => b.status === "completed").length;
    return { pending, confirmed, completed, total: bookings.length };
  }, [bookings]);

  const firstName =
    myProfile?.ownerName?.split(" ")[0] ||
    userName?.split(" ")[0] ||
    "there";

  const verifyTone =
    verificationStatus === "approved" || myProfile?.verificationStatus === "verified"
      ? "success"
      : verificationStatus === "pending" || myProfile?.verificationStatus === "pending"
        ? "warning"
        : "neutral";

  const attentionItems = [
    counts.pending > 0
      ? {
          key: "bookings",
          href: ROUTES.servicesManageBookings,
          label: `${counts.pending} booking${counts.pending === 1 ? "" : "s"} waiting`,
          tone: "terracotta" as const,
        }
      : null,
    myProfile?.listingActive === false
      ? {
          key: "hidden",
          href: ROUTES.servicesManageProfile,
          label: "Profile is hidden from the directory",
          tone: "amber" as const,
        }
      : null,
    !promo?.isActive
      ? {
          key: "promo",
          href: ROUTES.servicesManagePromotion,
          label: "Website button locked — activate promotion",
          tone: "indigo" as const,
        }
      : null,
    verificationStatus !== "approved" &&
    myProfile?.verificationStatus !== "verified"
      ? {
          key: "verify",
          href: ROUTES.servicesManageProfile,
          label: "Complete verification for a trust badge",
          tone: "amber" as const,
        }
      : null,
  ].filter(Boolean) as {
    key: string;
    href: string;
    label: string;
    tone: "terracotta" | "amber" | "indigo";
  }[];

  const updateBookingStatus = async (
    id: string,
    status: ServiceBooking["status"]
  ) => {
    try {
      const updated = await servicePlatformService.updateBooking(id, { status });
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update booking");
    }
  };

  if (!myProfile) return null;

  return (
    <DashboardPage className="space-y-6 py-6 pb-12 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-terracotta">
            Service portal
          </p>
          <h1 className="mt-1 font-serif text-3xl font-black text-indigo md:text-4xl">
            {greetingForHour(hour)}, {firstName}
          </h1>
          <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-sm font-semibold text-charcoal/60">
            <span className="font-bold text-charcoal">{myProfile.firmName}</span>
            <span className="text-charcoal/30">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {myProfile.category} · {myProfile.city}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={verifyTone}>{verificationStatus ?? myProfile.verificationStatus}</Badge>
          <Link
            href={serviceProfilePath(myProfile)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo/15 bg-white px-3 py-2 text-xs font-bold text-indigo transition-colors hover:border-terracotta/30 hover:text-terracotta"
          >
            Public profile <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {error ? (
        <Alert
          variant="danger"
          title="Something went wrong"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Pending",
            value: loading ? "…" : counts.pending,
            tone: "text-amber-700",
            href: ROUTES.servicesManageBookings,
          },
          {
            label: "Confirmed",
            value: loading ? "…" : counts.confirmed,
            tone: "text-emerald-700",
            href: ROUTES.servicesManageBookings,
          },
          {
            label: "Directory",
            value: myProfile.listingActive === false ? "Hidden" : "Listed",
            tone: "text-indigo",
            href: ROUTES.servicesManageProfile,
          },
          {
            label: "Website promo",
            value: promo?.isActive ? "Active" : "Off",
            tone: promo?.isActive ? "text-emerald-700" : "text-charcoal/50",
            href: ROUTES.servicesManagePromotion,
          },
        ].map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-[1.25rem] border border-indigo/10 bg-white px-4 py-3 shadow-sm transition-colors hover:border-terracotta/25"
          >
            <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
              {stat.label}
            </p>
            <p className={cn("mt-1 font-serif text-2xl font-black", stat.tone)}>{stat.value}</p>
          </Link>
        ))}
      </div>

      {attentionItems.length > 0 ? (
        <Panel rounded="3xl" padding="lg" className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
            Needs attention
          </p>
          <ul className="space-y-1.5">
            {attentionItems.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold transition-colors",
                    item.tone === "terracotta" && "bg-terracotta/10 text-terracotta hover:bg-terracotta/15",
                    item.tone === "amber" && "bg-amber-50 text-amber-800 hover:bg-amber-100",
                    item.tone === "indigo" && "bg-indigo/8 text-indigo hover:bg-indigo/12"
                  )}
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 opacity-70" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            href: ROUTES.servicesManageBookings,
            icon: Calendar,
            title: "Manage bookings",
            body: "Confirm, decline, or complete customer requests.",
          },
          {
            href: ROUTES.servicesManageProfile,
            icon: User,
            title: "Edit business profile",
            body: "Hours, portfolio, services, branding, and verification.",
          },
          {
            href: ROUTES.servicesManagePromotion,
            icon: Crown,
            title: "Website promotion",
            body: "Unlock the Visit Website button on your public page.",
          },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group rounded-3xl border border-indigo/10 bg-white p-5 shadow-sm transition-all hover:border-terracotta/30 hover:shadow-md"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
              <card.icon className="h-5 w-5" />
            </div>
            <h2 className="font-serif text-lg font-black text-indigo group-hover:text-terracotta">
              {card.title}
            </h2>
            <p className="mt-1.5 text-xs font-semibold leading-relaxed text-charcoal/55">
              {card.body}
            </p>
          </Link>
        ))}
      </div>

      <Panel
        title="Recent bookings"
        description={
          loading
            ? "Loading…"
            : counts.total === 0
              ? "No customer requests yet."
              : `${counts.pending} pending · ${counts.total} total`
        }
        rounded="3xl"
        padding="lg"
        actions={
          <Link href={ROUTES.servicesManageBookings}>
            <Button size="sm" variant="outline">
              View all
            </Button>
          </Link>
        }
      >
        {loading ? (
          <p className="text-sm font-semibold text-charcoal/45">Fetching bookings…</p>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sand bg-sand/20 px-4 py-8 text-center">
            <Eye className="mx-auto h-7 w-7 text-charcoal/25" />
            <p className="mt-3 text-sm font-bold text-charcoal/55">Waiting for first enquiry</p>
            <p className="mt-1 text-xs font-semibold text-charcoal/40">
              Share your public profile so customers can book a visit or consult.
            </p>
            <Link
              href={serviceProfilePath(myProfile)}
              className="mt-4 inline-flex text-xs font-bold text-terracotta hover:underline"
            >
              Open public profile →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.slice(0, 4).map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-sand bg-cream/30 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-bold text-charcoal">
                    {new Date(b.preferredAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-charcoal/55">{b.contactPhone}</p>
                  {b.message ? (
                    <p className="mt-1 line-clamp-2 text-xs font-semibold text-charcoal/65">
                      {b.message}
                    </p>
                  ) : null}
                  <Badge tone="neutral" className="mt-2">
                    {b.status}
                  </Badge>
                </div>
                {b.status === "pending" ? (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void updateBookingStatus(b.id, "confirmed")}
                    >
                      Confirm
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void updateBookingStatus(b.id, "cancelled")}
                    >
                      Decline
                    </Button>
                  </div>
                ) : b.status === "confirmed" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void updateBookingStatus(b.id, "completed")}
                  >
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                    Complete
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel
        title="Profile snapshot"
        description="Keep listing, verification, and contact details current."
        rounded="3xl"
        padding="lg"
        actions={
          <Link href={ROUTES.servicesManageProfile}>
            <Button size="sm">Edit profile</Button>
          </Link>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-sand/35 px-4 py-3">
            <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
              Owner
            </p>
            <p className="mt-1 text-sm font-bold text-charcoal">{myProfile.ownerName}</p>
            <p className="text-xs font-semibold text-charcoal/50">{myProfile.mobile}</p>
          </div>
          <div className="rounded-2xl bg-sand/35 px-4 py-3">
            <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
              Services
            </p>
            <p className="mt-1 text-sm font-bold text-charcoal">
              {(myProfile.servicesOffered ?? []).length} listed
            </p>
            <p className="text-xs font-semibold text-charcoal/50">
              {myProfile.listingActive === false ? "Hidden in directory" : "Visible in directory"}
            </p>
          </div>
          <div className="rounded-2xl bg-sand/35 px-4 py-3">
            <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
              Verification
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-charcoal">
              <ShieldCheck className="h-4 w-4 text-terracotta" />
              {verificationStatus ?? myProfile.verificationStatus ?? "unverified"}
            </p>
          </div>
        </div>
      </Panel>
    </DashboardPage>
  );
}
