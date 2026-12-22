"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { platformService, projectService } from "@/services";
import { DashboardShell, type DashboardNavSection } from "@/components/layout/DashboardShell";
import { ROUTES } from "@/constants/routes";
import {
  LayoutDashboard,
  Briefcase,
  Building2,
  CheckSquare,
  Tag,
  MapPin,
  Star,
  IndianRupee,
  FileText,
  MessageSquare,
  Shield,
  ShieldCheck,
  Users,
  Settings,
  FolderKanban,
  CreditCard,
  Wrench,
} from "@/lib/icons/lucide";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const {
    isLoggedIn,
    userEmail,
    userRole,
    userName,
    logout,
    sessionReady,
    properties,
  } = useApp();

  const [pendingFromAnalytics, setPendingFromAnalytics] = useState<number | null>(null);
  const [pendingProjects, setPendingProjects] = useState(0);

  useEffect(() => {
    if (!sessionReady || userRole !== "admin") return;
    let cancelled = false;
    (async () => {
      try {
        const [analytics, projectPage] = await Promise.all([
          platformService.getAnalytics(),
          projectService.listPage({ status: "Pending Review", limit: 1, offset: 0 }),
        ]);
        if (!cancelled) {
          setPendingFromAnalytics(analytics.pendingReview);
          setPendingProjects(projectPage.total);
        }
      } catch {
        if (!cancelled) {
          setPendingFromAnalytics(null);
          setPendingProjects(0);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionReady, userRole]);

  const pendingFromProperties = properties.filter(
    (p) => p.status === "Pending Review"
  ).length;
  const pendingCount = (pendingFromAnalytics ?? pendingFromProperties) + pendingProjects;

  const isAdmin = isLoggedIn && userRole === "admin";

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const navSections: DashboardNavSection[] = useMemo(
    () => [
      {
        title: "Workspace",
        items: [
          { href: ROUTES.admin, label: "Overview", icon: LayoutDashboard, exact: true },
          {
            href: ROUTES.adminApprovals,
            label: "Approvals",
            icon: CheckSquare,
            badge: "approvals",
          },
          { href: ROUTES.adminMessages, label: "Messages", icon: MessageSquare },
          { href: ROUTES.adminReports, label: "Reports", icon: FileText },
        ],
      },
      {
        title: "Inventory",
        items: [
          { href: ROUTES.adminProperties, label: "Properties", icon: Building2 },
          { href: ROUTES.adminProjects, label: "Projects", icon: FolderKanban },
        ],
      },
      {
        title: "People",
        items: [
          { href: ROUTES.adminUsers, label: "Users", icon: Users },
          { href: ROUTES.adminDealers, label: "Dealers", icon: Briefcase },
        ],
      },
      {
        title: "Services",
        items: [
          { href: ROUTES.adminServices, label: "Directory", icon: Wrench },
          {
            href: ROUTES.adminServiceVerifications,
            label: "Verifications",
            icon: ShieldCheck,
          },
        ],
      },
      {
        title: "Catalog",
        items: [
          { href: ROUTES.adminCategories, label: "Categories", icon: Tag },
          { href: ROUTES.adminLocations, label: "Locations", icon: MapPin },
          { href: ROUTES.adminAmenities, label: "Amenities", icon: Star },
          { href: ROUTES.adminPricing, label: "Pricing", icon: IndianRupee },
          { href: ROUTES.adminSubscription, label: "Subscription", icon: CreditCard },
        ],
      },
      {
        title: "Platform",
        items: [{ href: ROUTES.adminSettings, label: "Settings", icon: Settings }],
      },
    ],
    []
  );

  const accessDenied = (
    <div className="flex min-h-screen items-center justify-center bg-cream p-6">
      <div className="w-full max-w-md rounded-3xl border border-indigo/10 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-500/20 bg-rose-500/10 text-rose-500">
          <Shield className="h-8 w-8" />
        </div>
        <h1 className="mb-3 font-serif text-2xl font-black text-charcoal">Admin Access Only</h1>
        <p className="mb-8 text-sm font-semibold leading-relaxed text-charcoal/50">
          This area is restricted to the platform administrator. Sign in with the seeded admin
          account.
        </p>
        <Link
          href="/login"
          className="mb-3 block w-full rounded-xl bg-terracotta py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-terracotta/15 transition-colors hover:bg-terracotta-hover"
        >
          Sign In
        </Link>
        <Link
          href="/"
          className="block w-full rounded-xl border border-indigo/10 py-3.5 text-xs font-bold uppercase tracking-wider text-charcoal/60 transition-colors hover:bg-indigo/5"
        >
          Back to Website
        </Link>
      </div>
    </div>
  );

  return (
    <DashboardShell
      portalLabel="Admin Portal"
      accent="terracotta"
      brandIcon={<Shield className="h-4 w-4 text-white" />}
      profileName={userName || "Super Admin"}
      profileEmail={userEmail || ""}
      profileInitial="A"
      navSections={navSections}
      getBadgeCount={(badge) => {
        if (badge === "approvals") return pendingCount;
        return 0;
      }}
      onLogout={handleLogout}
      hideTopBar
      showPublicSiteLink
      publicSiteHref={ROUTES.home}
      publicSiteLabel="View website"
      ready={sessionReady}
      accessDenied={!isAdmin ? accessDenied : undefined}
    >
      {children}
    </DashboardShell>
  );
}
