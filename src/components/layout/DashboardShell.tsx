"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ExternalLink, LogOut, Menu, X, type LucideIcon } from "@/lib/icons/lucide";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/cn";
import { PageLoader, SearchInput, Avatar } from "@/components/ui";
import { DASHBOARD_GUTTER_X } from "@/components/layout/DashboardPage";

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: string;
  query?: Record<string, string>;
}

export interface DashboardNavSection {
  title: string;
  items: DashboardNavItem[];
}

export interface DashboardShellProps {
  children: React.ReactNode;
  portalLabel: string;
  accent?: "terracotta" | "indigo";
  brandIcon?: React.ReactNode;
  profileName: string;
  profileEmail: string;
  profileInitial?: string;
  /** Broker/dealer logo or avatar URL shown in the sidebar profile block. */
  profileImageUrl?: string | null;
  navSections: DashboardNavSection[];
  getBadgeCount?: (badge?: string) => number;
  publicSiteHref?: string;
  publicSiteLabel?: string;
  /** When false, hides the sidebar “View Public Site” footer link. Defaults to true. */
  showPublicSiteLink?: boolean;
  onLogout: () => void;
  topBarExtra?: React.ReactNode;
  searchPlaceholder?: string;
  /** When true, hides the sticky top bar (search + extras). Mobile menu toggle remains available. */
  hideTopBar?: boolean;
  ready?: boolean;
  accessDenied?: React.ReactNode;
}

function navItemHref(item: DashboardNavItem): string {
  if (!item.query) return item.href;
  return `${item.href}?${new URLSearchParams(item.query).toString()}`;
}

function NavBadge({
  count,
  active,
  accent,
}: {
  count: number;
  active: boolean;
  accent: "terracotta" | "indigo";
}) {
  if (count <= 0) return null;
  const label = count > 99 ? "99+" : String(count);
  return (
    <span
      className={cn(
        "min-w-[1.25rem] rounded-full px-1.5 py-0.5 text-center text-[9px] font-black tabular-nums",
        active
          ? "bg-white/20 text-white"
          : accent === "terracotta"
            ? "bg-terracotta/12 text-terracotta"
            : "bg-indigo/10 text-indigo"
      )}
      aria-label={`${count} updates`}
    >
      {label}
    </span>
  );
}

interface SidebarContentProps {
  brandIcon?: React.ReactNode;
  portalLabel: string;
  profileName: string;
  profileEmail: string;
  profileImageUrl?: string | null;
  accent: "terracotta" | "indigo";
  navSections: DashboardNavSection[];
  isActive: (item: DashboardNavItem) => boolean;
  getBadgeCount?: (badge?: string) => number;
  publicSiteHref: string;
  publicSiteLabel: string;
  showPublicSiteLink: boolean;
  onLogout: () => void;
  onNavClick: (href: string) => void;
  setSidebarOpen: (open: boolean) => void;
  activeClasses: string;
  idleHover: string;
  iconIdle: string;
}

function SidebarContent({
  brandIcon,
  portalLabel,
  profileName,
  profileEmail,
  profileImageUrl,
  accent,
  navSections,
  isActive,
  getBadgeCount,
  publicSiteHref,
  publicSiteLabel,
  showPublicSiteLink,
  onLogout,
  onNavClick,
  setSidebarOpen,
  activeClasses,
  idleHover,
  iconIdle,
}: SidebarContentProps) {
  const sectionLabel =
    accent === "terracotta" ? "text-terracotta/50" : "text-indigo/40";
  const brandChip =
    accent === "terracotta" ? "bg-terracotta" : "bg-indigo";

  return (
    <div className="flex h-full select-none flex-col bg-sand/40 text-charcoal">
      <div className="shrink-0 border-b border-indigo/5 bg-white/50 px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          {brandIcon ? (
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg shadow-sm",
                brandChip
              )}
            >
              {brandIcon}
            </div>
          ) : null}
          <div className="flex min-w-0 flex-col">
            <span className="font-logo text-sm leading-none text-indigo">SqftGo</span>
            <span
              className={cn(
                "mt-0.5 text-[8px] font-black uppercase tracking-wider",
                accent === "terracotta" ? "text-terracotta" : "text-indigo/70"
              )}
            >
              {portalLabel}
            </span>
          </div>
        </Link>
      </div>

      <div className="shrink-0 border-b border-indigo/5 bg-white/25 px-5 py-4">
        <div className="flex items-center gap-3">
          <Avatar
            name={profileName}
            src={profileImageUrl}
            size="md"
            shape="rounded"
            tone={accent === "terracotta" ? "terracotta" : "indigo"}
            className="bg-white shadow-sm"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold leading-tight text-charcoal">
              {profileName}
            </p>
            <p className="mt-0.5 truncate text-[10px] font-semibold text-charcoal/40">
              {profileEmail}
            </p>
          </div>
        </div>
      </div>

      <nav
        className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4"
        aria-label={`${portalLabel} navigation`}
      >
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            <p
              className={cn(
                "mb-1.5 pl-3 text-[9px] font-black uppercase tracking-widest",
                sectionLabel
              )}
            >
              {section.title}
            </p>
            {section.items.map((item) => {
              const Icon = item.icon;
              const match = isActive(item);
              const badgeCount = getBadgeCount?.(item.badge) ?? 0;
              const href = navItemHref(item);
              return (
                <Link
                  key={`${item.href}-${item.label}`}
                  href={href}
                  onClick={() => {
                    onNavClick(href);
                    setSidebarOpen(false);
                  }}
                  className={cn(
                    "group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all duration-200",
                    match ? activeClasses : idleHover
                  )}
                  aria-current={match ? "page" : undefined}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        match ? "text-white" : iconIdle
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <NavBadge count={badgeCount} active={match} accent={accent} />
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-1 border-t border-indigo/5 bg-white/45 p-3">
        {showPublicSiteLink ? (
          <Link
            href={publicSiteHref}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all",
              idleHover
            )}
          >
            <ExternalLink className={cn("h-4 w-4", iconIdle)} />
            <span>{publicSiteLabel}</span>
          </Link>
        ) : null}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-rose-600 transition-all hover:bg-rose-500/5 hover:text-rose-500"
        >
          <LogOut className="h-4 w-4" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );
}

function DashboardShellInner({
  children,
  portalLabel,
  accent = "terracotta",
  brandIcon,
  profileName,
  profileEmail,
  profileImageUrl,
  navSections,
  getBadgeCount,
  publicSiteHref = "/",
  publicSiteLabel = "View Public Site",
  showPublicSiteLink = true,
  onLogout,
  topBarExtra,
  searchPlaceholder = "Search dashboard...",
  hideTopBar = false,
  ready = true,
  accessDenied,
}: DashboardShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname, searchKey]);

  const activeClasses =
    accent === "terracotta"
      ? "bg-terracotta text-white shadow-md shadow-terracotta/15"
      : "bg-indigo text-white shadow-md shadow-indigo/15";
  const idleHover =
    accent === "terracotta"
      ? "text-charcoal/65 hover:text-terracotta hover:bg-terracotta/5"
      : "text-charcoal/65 hover:text-indigo hover:bg-indigo/5";
  const iconIdle =
    accent === "terracotta"
      ? "text-terracotta/60 group-hover:text-terracotta"
      : "text-indigo/60 group-hover:text-indigo";

  if (!ready) {
    return (
      <div className="min-h-screen bg-cream">
        <PageLoader label="Loading portal…" />
      </div>
    );
  }

  if (accessDenied) {
    return <>{accessDenied}</>;
  }

  const isActive = (item: DashboardNavItem) => {
    const href = navItemHref(item);
    if (pendingHref) {
      return pendingHref === href;
    }

    if (item.query) {
      const matchesQuery = Object.entries(item.query).every(
        ([key, value]) => searchParams.get(key) === value
      );
      return pathname === item.href && matchesQuery;
    }

    // Plain path items yield to query-filtered siblings (e.g. Drafts).
    if (searchParams.get("status") && pathname === item.href) {
      return false;
    }

    return item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const sidebarContentProps: SidebarContentProps = {
    brandIcon,
    portalLabel,
    profileName,
    profileEmail,
    profileImageUrl,
    accent,
    navSections,
    isActive,
    getBadgeCount,
    publicSiteHref,
    publicSiteLabel,
    showPublicSiteLink,
    onLogout,
    onNavClick: setPendingHref,
    setSidebarOpen,
    activeClasses,
    idleHover,
    iconIdle,
  };

  return (
    <div className="flex h-screen bg-cream text-charcoal font-sans overflow-hidden">
      <aside className="hidden lg:flex w-64 xl:w-70 bg-sand/40 border-r border-indigo/10 flex-col shrink-0">
        <SidebarContent {...sidebarContentProps} />
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
              aria-hidden
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 450, damping: 40 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 w-72 bg-sand/40 border-r border-indigo/10 z-50 flex flex-col"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
            >
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setSidebarOpen(false)}
                className="absolute top-4.5 right-4.5 p-2 bg-indigo/5 hover:bg-indigo/10 text-charcoal rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <SidebarContent {...sidebarContentProps} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header
          className={cn(
            "sticky top-0 z-30 flex shrink-0 items-center justify-between gap-3 border-b border-indigo/5 bg-white/80 py-3 backdrop-blur-md sm:py-3.5",
            DASHBOARD_GUTTER_X
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-indigo transition-colors hover:bg-indigo/5 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            {hideTopBar ? (
              <div className="min-w-0">
                <p className="truncate font-logo text-sm leading-none text-indigo lg:hidden">
                  SqftGo
                </p>
                <p className="mt-0.5 truncate text-[9px] font-black uppercase tracking-wider text-terracotta lg:hidden">
                  {portalLabel}
                </p>
                <p className="hidden text-[10px] font-black uppercase tracking-[0.18em] text-charcoal/40 lg:block">
                  {portalLabel}
                </p>
              </div>
            ) : (
              <SearchInput
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                accent={accent === "terracotta" ? "terracotta" : "indigo"}
                containerClassName="hidden sm:block flex-none min-w-0 w-56"
                className="py-2"
              />
            )}
          </div>
          {topBarExtra ? <div className="shrink-0">{topBarExtra}</div> : null}
        </header>

        <main
          className={cn(
            "flex-1 overflow-y-auto py-5 sm:py-6 lg:py-8",
            DASHBOARD_GUTTER_X
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export function DashboardShell(props: DashboardShellProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-cream">
          <PageLoader label="Loading portal…" />
        </div>
      }
    >
      <DashboardShellInner {...props} />
    </Suspense>
  );
}

export default DashboardShell;
