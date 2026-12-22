"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { findMyServiceProfile } from "@/features/services";
import { servicePlatformService } from "@/services";
import { DashboardShell, type DashboardNavSection } from "@/components/layout/DashboardShell";
import { serviceProfilePath } from "@/lib/services/public-profile-path";
import { ROUTES } from "@/constants/routes";
import {
  Briefcase,
  Calendar,
  Crown,
  LayoutDashboard,
  ShieldAlert,
  User,
} from "@/lib/icons/lucide";

export default function ServiceProviderManageLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const {
    isLoggedIn,
    sessionReady,
    userEmail,
    userName,
    userProfile,
    directoryProfiles,
    directoryProfilesReady,
    logout,
  } = useApp();

  const myProfile = useMemo(
    () => findMyServiceProfile(directoryProfiles, userProfile?.id, userEmail),
    [directoryProfiles, userProfile?.id, userEmail]
  );

  const [pendingBookings, setPendingBookings] = useState(0);

  useEffect(() => {
    if (!sessionReady) return;
    if (!isLoggedIn) {
      router.replace(
        `${ROUTES.servicesLogin}?next=${encodeURIComponent(ROUTES.servicesManage)}`
      );
    }
  }, [sessionReady, isLoggedIn, router]);

  useEffect(() => {
    if (!myProfile?.id) {
      setPendingBookings(0);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await servicePlatformService.listOwnerBookings(myProfile.id);
        if (cancelled) return;
        setPendingBookings(res.items.filter((b) => b.status === "pending").length);
      } catch {
        if (!cancelled) setPendingBookings(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [myProfile?.id]);

  const navSections: DashboardNavSection[] = useMemo(
    () => [
      {
        title: "Workspace",
        items: [
          {
            href: ROUTES.servicesManage,
            label: "Overview",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            href: ROUTES.servicesManageBookings,
            label: "Bookings",
            icon: Calendar,
            badge: "bookings",
          },
        ],
      },
      {
        title: "Business",
        items: [
          {
            href: ROUTES.servicesManageProfile,
            label: "Business profile",
            icon: User,
          },
          {
            href: ROUTES.servicesManagePromotion,
            label: "Website promotion",
            icon: Crown,
          },
        ],
      },
    ],
    []
  );

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const ready = sessionReady && directoryProfilesReady;

  const accessDenied = !isLoggedIn ? (
    <div className="flex min-h-screen items-center justify-center bg-cream p-6">
      <div className="w-full max-w-md rounded-3xl border border-indigo/10 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo/20 bg-indigo/10 text-indigo">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="mb-3 font-serif text-2xl font-black text-charcoal">
          Service provider sign-in
        </h1>
        <p className="mb-8 text-sm font-semibold leading-relaxed text-charcoal/50">
          Sign in with the mobile number linked to your registered business.
        </p>
        <Link
          href={`${ROUTES.servicesLogin}?next=${encodeURIComponent(ROUTES.servicesManage)}`}
          className="mb-3 block w-full rounded-xl bg-terracotta py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-terracotta-hover"
        >
          Service provider login
        </Link>
        <Link
          href={ROUTES.servicesRegister}
          className="mb-3 block w-full rounded-xl border border-indigo/20 py-3.5 text-xs font-bold uppercase tracking-wider text-indigo transition-colors hover:bg-indigo/5"
        >
          Register your business
        </Link>
        <Link
          href={ROUTES.services}
          className="block w-full rounded-xl border border-indigo/10 py-3.5 text-xs font-bold uppercase tracking-wider text-charcoal/60 transition-colors hover:bg-indigo/5"
        >
          Browse services
        </Link>
      </div>
    </div>
  ) : !myProfile && ready ? (
    <div className="flex min-h-screen items-center justify-center bg-cream p-6">
      <div className="w-full max-w-md rounded-3xl border border-indigo/10 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-terracotta/20 bg-terracotta/10 text-terracotta">
          <Briefcase className="h-8 w-8" />
        </div>
        <h1 className="mb-3 font-serif text-2xl font-black text-charcoal">
          Create your service profile
        </h1>
        <p className="mb-8 text-sm font-semibold leading-relaxed text-charcoal/50">
          You&apos;re signed in, but no service business is linked yet. Register once to manage
          bookings, verification, and promotions here.
        </p>
        <Link
          href={ROUTES.servicesRegister}
          className="mb-3 block w-full rounded-xl bg-terracotta py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-terracotta-hover"
        >
          List your business
        </Link>
        <Link
          href={ROUTES.services}
          className="block w-full rounded-xl border border-indigo/10 py-3.5 text-xs font-bold uppercase tracking-wider text-charcoal/60 transition-colors hover:bg-indigo/5"
        >
          Back to services
        </Link>
      </div>
    </div>
  ) : undefined;

  const publicSiteHref = myProfile ? serviceProfilePath(myProfile) : ROUTES.servicesRegister;
  const publicSiteLabel = myProfile ? "View public profile" : "Complete business profile";

  return (
    <DashboardShell
      portalLabel="Service Portal"
      accent="terracotta"
      brandIcon={<Briefcase className="h-5 w-5" />}
      profileName={myProfile?.firmName || userName || "Service provider"}
      profileEmail={userEmail || myProfile?.email || ""}
      profileInitial={myProfile?.ownerName?.charAt(0) || userName?.charAt(0) || "S"}
      profileImageUrl={myProfile?.logoUrl}
      navSections={navSections}
      getBadgeCount={(badge) => (badge === "bookings" ? pendingBookings : 0)}
      onLogout={handleLogout}
      hideTopBar
      publicSiteHref={publicSiteHref}
      publicSiteLabel={publicSiteLabel}
      ready={ready}
      accessDenied={accessDenied}
    >
      {children}
    </DashboardShell>
  );
}
