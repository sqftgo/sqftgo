"use client";

/**
 * Client profile layout — researched via Firecrawl (Eleken, Bricx, Medium UX).
 * Pattern: GitHub / Ricochet two-column (sticky identity sidebar + main activity)
 * + Airbnb trust badges up front.
 */

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { usePropertiesQuery } from "@/hooks/queries/marketplace";
import { ROUTES } from "@/constants/routes";
import { listingStatusLabel } from "@/lib/user-listings";
import {
  Heart,
  MapPin,
  Mail,
  Edit2,
  User,
  LogOut,
  Home,
  Building2,
  MessageSquare,
  CalendarCheck,
  Phone,
  ShieldCheck,
} from "@/lib/icons/lucide";
import {
  Avatar,
  Badge,
  Button,
  Panel,
  StatCard,
  KpiGrid,
  EmptyState,
} from "@/components/ui";
import { ClientPortalHeader } from "@/components/shared/ClientPortalHeader";

export default function ProfilePage() {
  const {
    isLoggedIn,
    sessionReady,
    userEmail,
    userRole,
    userName,
    userProfile,
    favorites,
    favoritesReady,
    properties,
    inquiries,
    inquiriesReady,
    visits,
    visitsReady,
    logout,
  } = useApp();
  const router = useRouter();
  const isClient = userRole !== "broker" && userRole !== "admin";
  const mineQuery = usePropertiesQuery({ mine: true, limit: 20 });

  const displayName =
    (userProfile?.name || userName || "").trim() ||
    userEmail.split("@")[0] ||
    "Client";

  const myListings = mineQuery.data?.items ?? [];
  const inquiryCount = useMemo(
    () => Object.values(inquiries).reduce((n, rows) => n + rows.length, 0),
    [inquiries]
  );
  const upcomingVisits = useMemo(
    () =>
      visits.filter(
        (v) => v.status === "Confirmed" || v.status === "Pending Approval"
      ).length,
    [visits]
  );
  const savedProps = useMemo(
    () => properties.filter((p) => favorites.includes(p.id)).slice(0, 4),
    [properties, favorites]
  );

  const completionBits = [
    Boolean(userProfile?.name || userName),
    Boolean(userProfile?.phone),
    Boolean(userProfile?.city),
    Boolean(userProfile?.bio),
    Boolean(userProfile?.avatar),
  ];
  const completionFilled = completionBits.filter(Boolean).length;
  const completion = Math.round((completionFilled / completionBits.length) * 100);

  const listingStatus = userProfile?.listingStatus ?? "none";
  const verifyTone =
    listingStatus === "approved"
      ? ("success" as const)
      : listingStatus === "pending"
        ? ("warning" as const)
        : listingStatus === "rejected"
          ? ("danger" as const)
          : ("info" as const);

  const joinedLabel = userProfile?.joinedDate
    ? new Date(userProfile.joinedDate).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      })
    : null;

  const handleLogout = () => {
    void logout().finally(() => router.push("/"));
  };

  const formatPrice = (v: number) =>
    "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(v);

  if (!sessionReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <p className="text-sm font-semibold text-charcoal/50">Loading your profile…</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <EmptyState
          title="Sign In Required"
          description="Please login to view your profile."
          icon={<User className="w-8 h-8 text-indigo/40" />}
        >
          <Link href="/login?next=/profile">
            <Button variant="secondary" fullWidth>
              Sign In
            </Button>
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-10">
      <ClientPortalHeader
        title="Your profile"
        description="Manage your details and track your activity on SqftGo."
      />

      {/* GitHub / Ricochet: sticky identity sidebar + main activity column */}
      <div className="lg:grid lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:gap-8 lg:items-start space-y-6 lg:space-y-0">
        {/* ——— Identity sidebar ——— */}
        <aside className="lg:sticky lg:top-24 space-y-4">
          <Panel padding="lg" rounded="3xl" className="shadow-lg bg-white/90">
            <div className="flex flex-col items-center text-center sm:items-start sm:text-left lg:items-center lg:text-center gap-4">
              <Avatar
                name={displayName}
                src={userProfile?.avatar}
                size="xl"
                shape="rounded"
                tone="indigo"
                className="ring-4 ring-sand/60"
              />
              <div className="min-w-0 w-full">
                <h2 className="text-xl font-serif font-black text-charcoal capitalize truncate">
                  {displayName}
                </h2>
                <p className="text-sm text-charcoal/50 font-semibold truncate mt-0.5" title={userEmail}>
                  {userEmail}
                </p>

                <div className="flex flex-wrap justify-center sm:justify-start lg:justify-center gap-2 mt-3">
                  {userRole === "admin" ? (
                    <Badge tone="warning">Superadmin</Badge>
                  ) : userRole === "broker" ? (
                    <Badge tone="primary">Verified Dealer</Badge>
                  ) : (
                    <Badge tone="info">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]" />
                        Verified Client
                      </span>
                    </Badge>
                  )}
                  {isClient ? (
                    <Badge tone={verifyTone} size="sm">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        {listingStatusLabel(listingStatus)}
                      </span>
                    </Badge>
                  ) : null}
                </div>

                {joinedLabel ? (
                  <p className="text-[11px] font-semibold text-charcoal/40 mt-3">
                    Member since {joinedLabel}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Completion — Airbnb/Eleken: surface important account health */}
            <div className="mt-5 pt-4 border-t border-indigo/8">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
                  Profile completion
                </span>
                <span className="text-xs font-bold text-indigo">{completion}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-sand overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo transition-[width] duration-500"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <p className="text-[11px] text-charcoal/45 font-medium mt-1.5">
                {completionFilled} of {completionBits.length} fields · name, phone, city, bio, photo
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <Link href={ROUTES.profileEdit} className="block">
                <Button variant="secondary" size="sm" fullWidth>
                  <Edit2 className="w-3.5 h-3.5" /> Edit profile
                </Button>
              </Link>
              {userRole === "broker" ? (
                <Link href={ROUTES.dealerDashboard} className="block">
                  <Button variant="outline" size="sm" fullWidth>
                    <Building2 className="w-3.5 h-3.5" /> Dealer Dashboard
                  </Button>
                </Link>
              ) : null}
              {userRole === "admin" ? (
                <Link href={ROUTES.admin} className="block">
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    className="text-terracotta border-terracotta/20"
                  >
                    <Building2 className="w-3.5 h-3.5" /> Admin Panel
                  </Button>
                </Link>
              ) : null}
            </div>
          </Panel>

          {/* Contact card — view mode; edit via dedicated page (Eleken) */}
          <Panel rounded="3xl" padding="md" className="bg-white/80">
            <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40 mb-3">
              Contact
            </p>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-charcoal/35 mt-0.5 shrink-0" />
                <span className="font-semibold text-charcoal/80 break-all">{userEmail}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-charcoal/35 mt-0.5 shrink-0" />
                {userProfile?.phone ? (
                  <span className="font-semibold text-charcoal/80">{userProfile.phone}</span>
                ) : (
                  <Link href={ROUTES.profileEdit} className="font-semibold text-indigo hover:underline">
                    Add phone
                  </Link>
                )}
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-charcoal/35 mt-0.5 shrink-0" />
                {userProfile?.city ? (
                  <span className="font-semibold text-charcoal/80">{userProfile.city}</span>
                ) : (
                  <Link href={ROUTES.profileEdit} className="font-semibold text-indigo hover:underline">
                    Add city
                  </Link>
                )}
              </li>
            </ul>
            {userProfile?.bio ? (
              <p className="mt-4 pt-3 border-t border-indigo/8 text-sm text-charcoal/65 font-medium leading-relaxed">
                {userProfile.bio}
              </p>
            ) : (
              <p className="mt-4 pt-3 border-t border-indigo/8 text-sm text-charcoal/40 font-medium">
                <Link href={ROUTES.profileEdit} className="text-indigo hover:underline font-semibold">
                  Add a short bio
                </Link>
              </p>
            )}
          </Panel>

          {/* Sign out separated (NWORX / Eleken: destructive away from routine) */}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold text-charcoal/55 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </aside>

        {/* ——— Main column ——— */}
        <div className="space-y-6 min-w-0">
          <KpiGrid className={isClient ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3"}>
            <Link href={ROUTES.favorites}>
              <StatCard
                label="Saved"
                value={favoritesReady ? favorites.length : "—"}
                icon={<Heart className="w-4 h-4 text-indigo" />}
                tone="indigo"
              />
            </Link>
            <Link href={ROUTES.myInquiries}>
              <StatCard
                label="Inquiries sent"
                value={inquiriesReady ? inquiryCount : "—"}
                icon={<MessageSquare className="w-4 h-4 text-indigo" />}
              />
            </Link>
            {isClient ? (
              <Link href={ROUTES.myListings}>
                <StatCard
                  label="My listings"
                  value={mineQuery.isPending ? "—" : myListings.length}
                  icon={<Home className="w-4 h-4 text-indigo" />}
                />
              </Link>
            ) : null}
            <Link href={ROUTES.myVisits}>
              <StatCard
                label="Upcoming visits"
                value={visitsReady ? upcomingVisits : "—"}
                icon={<CalendarCheck className="w-4 h-4 text-indigo" />}
              />
            </Link>
          </KpiGrid>

          {/* Saved properties — Figma/marketplace “work” in the main column */}
          <Panel
            title="Saved properties"
            rounded="3xl"
            padding="none"
            actions={
              favorites.length > 0 ? (
                <Link
                  href={ROUTES.favorites}
                  className="text-[10px] font-black text-indigo uppercase tracking-wider hover:underline"
                >
                  View all ({favorites.length})
                </Link>
              ) : null
            }
          >
            {!favoritesReady ? (
              <p className="p-5 text-sm font-semibold text-charcoal/50">Loading shortlist…</p>
            ) : favorites.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No saved properties yet"
                  description="Shortlist homes you like while browsing listings."
                >
                  <Link href={ROUTES.listings}>
                    <Button variant="secondary" size="sm">
                      Browse listings
                    </Button>
                  </Link>
                </EmptyState>
              </div>
            ) : savedProps.length === 0 ? (
              <p className="p-5 text-sm font-semibold text-charcoal/50">
                You have {favorites.length} saved{" "}
                {favorites.length === 1 ? "property" : "properties"}. Open Shortlist to load them.
              </p>
            ) : (
              <div className="divide-y divide-indigo/5">
                {savedProps.map((prop) => (
                  <Link
                    key={prop.id}
                    href={`/property/${prop.id}`}
                    className="flex items-center gap-4 p-4 hover:bg-indigo/5 transition-colors"
                  >
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-sand/35 shrink-0">
                      {prop.images?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prop.images[0]}
                          alt={prop.title}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-charcoal truncate">{prop.title}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-charcoal/30" />
                        <p className="text-[10px] text-charcoal/50 font-semibold">
                          {[prop.locality, prop.city].filter(Boolean).join(", ")}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-serif font-black text-indigo shrink-0">
                      {formatPrice(prop.price)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
