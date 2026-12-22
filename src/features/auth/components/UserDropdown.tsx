"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  LogOut,
  Building2,
  Users,
  MessageSquare,
  Briefcase,
  Sliders,
  Calendar,
  PlusCircle,
  Wrench,
} from "@/lib/icons/lucide";
import { ROUTES } from "@/constants/routes";

interface UserDropdownProps {
  userEmail: string;
  userName?: string;
  userAvatar?: string | null;
  userRole: "user" | "broker" | "admin" | null;
  onClose: () => void;
  onLogout: () => void;
  align?: "left" | "right";
}

const itemClass =
  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium text-charcoal/80 hover:text-indigo hover:bg-sand/40 transition-colors group";

const iconClass =
  "w-[18px] h-[18px] shrink-0 text-charcoal/40 group-hover:text-indigo transition-colors";

export const UserDropdown: React.FC<UserDropdownProps> = ({
  userEmail,
  userName,
  userAvatar,
  userRole,
  onClose,
  onLogout,
  align = "right",
}) => {
  const router = useRouter();
  const isAdmin = userRole === "admin" || userEmail === "admin@sqftgo.com";
  const isBroker = userRole === "broker";
  const displayName = (userName || "").trim() || userEmail;
  const initial = displayName ? displayName.charAt(0).toUpperCase() : "U";

  const headerHref = isAdmin
    ? "/admin"
    : isBroker
      ? "/dealer/dashboard"
      : ROUTES.profile;

  const handleLogoutClick = () => {
    onLogout();
    onClose();
    router.push("/");
  };

  const handleItemClick = () => {
    onClose();
  };

  return (
    <div
      className={`absolute z-[100] mt-3 w-[280px] rounded-2xl bg-white text-charcoal shadow-[0_12px_40px_rgba(27,56,100,0.12)] border border-charcoal/8 overflow-hidden flex flex-col ${
        align === "right" ? "right-0" : "left-0"
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Upward caret */}
      <div
        className={`absolute -top-[7px] w-3.5 h-3.5 rotate-45 bg-[#faf8f4] border-t border-l border-charcoal/8 z-[101] ${
          align === "right" ? "right-6" : "left-6"
        }`}
      />

      <Link
        href={headerHref}
        onClick={handleItemClick}
        className="px-4 py-3.5 bg-[#faf8f4] border-b border-charcoal/6 flex items-center gap-3 hover:bg-[#f5f1ea] transition-colors"
      >
        <div className="w-11 h-11 rounded-2xl bg-indigo text-white flex items-center justify-center font-bold text-sm overflow-hidden shrink-0 ring-2 ring-white shadow-sm">
          {userAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={userAvatar} alt="" className="w-full h-full object-cover" />
          ) : (
            initial
          )}
        </div>
        <div className="flex flex-col min-w-0 gap-0.5">
          <span className="text-sm font-semibold text-charcoal truncate leading-tight" title={displayName}>
            {displayName}
          </span>
          <span className="text-xs text-charcoal/45 truncate leading-tight" title={userEmail}>
            {userEmail}
          </span>
          <span className="text-[10px] font-bold tracking-[0.08em] uppercase mt-0.5 flex items-center gap-1.5">
            {isAdmin ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-terracotta" />
                <span className="text-terracotta">Superadmin</span>
              </>
            ) : isBroker ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-emerald-600">Verified Dealer</span>
              </>
            ) : (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]" />
                <span className="text-[#3b82f6]">Verified Client</span>
              </>
            )}
          </span>
        </div>
      </Link>

      <div className="px-2 py-2 flex flex-col gap-0.5 max-h-[380px] overflow-y-auto no-scrollbar">
        {isAdmin ? (
          <>
            <div className="px-3 pt-1.5 pb-1 text-[10px] font-semibold text-charcoal/35 uppercase tracking-[0.12em]">
              Admin Portal
            </div>

            <Link href="/admin" onClick={handleItemClick} className={itemClass}>
              <Sliders className={iconClass} />
              <span>Admin Dashboard</span>
            </Link>

            <Link href="/admin/properties" onClick={handleItemClick} className={itemClass}>
              <Building2 className={iconClass} />
              <span>Properties</span>
            </Link>

            <Link href="/admin/dealers" onClick={handleItemClick} className={itemClass}>
              <Briefcase className={iconClass} />
              <span>Dealers</span>
            </Link>

            <Link href="/admin/approvals" onClick={handleItemClick} className={itemClass}>
              <MessageSquare className={iconClass} />
              <span>Approvals</span>
            </Link>

            <Link href="/admin/users" onClick={handleItemClick} className={itemClass}>
              <Users className={iconClass} />
              <span>Users</span>
            </Link>
          </>
        ) : isBroker ? (
          <>
            <div className="px-3 pt-1.5 pb-1 text-[10px] font-semibold text-charcoal/35 uppercase tracking-[0.12em]">
              Dealer Console
            </div>

            <Link href="/dealer/dashboard" onClick={handleItemClick} className={itemClass}>
              <Sliders className={iconClass} />
              <span>Dealer Dashboard</span>
            </Link>

            <Link href="/services" onClick={handleItemClick} className={itemClass}>
              <Briefcase className={iconClass} />
              <span>Services Directory</span>
            </Link>
          </>
        ) : (
          <>
            <div className="px-3 pt-1.5 pb-1 text-[10px] font-semibold text-charcoal/35 uppercase tracking-[0.12em]">
              Client Portal
            </div>

            <Link href={ROUTES.profile} onClick={handleItemClick} className={itemClass}>
              <User className={iconClass} />
              <span>My Profile</span>
            </Link>

            <Link href={ROUTES.myListings} onClick={handleItemClick} className={itemClass}>
              <Building2 className={iconClass} />
              <span>My listings</span>
            </Link>

            <Link href={ROUTES.postProperty} onClick={handleItemClick} className={itemClass}>
              <PlusCircle className={iconClass} />
              <span>Post Property</span>
            </Link>

            <Link href={ROUTES.myInquiries} onClick={handleItemClick} className={itemClass}>
              <MessageSquare className={iconClass} />
              <span>My Inquiries</span>
            </Link>

            <Link href={ROUTES.myVisits} onClick={handleItemClick} className={itemClass}>
              <Calendar className={iconClass} />
              <span>My Visits</span>
            </Link>

            <Link href={ROUTES.myServiceBookings} onClick={handleItemClick} className={itemClass}>
              <Wrench className={iconClass} />
              <span>Service Bookings</span>
            </Link>

            <Link href={ROUTES.servicesManage} onClick={handleItemClick} className={itemClass}>
              <Briefcase className={iconClass} />
              <span>Service Portal</span>
            </Link>
          </>
        )}

        <div className="border-t border-charcoal/6 mx-1 mt-1.5 mb-0.5" />

        <button
          suppressHydrationWarning
          type="button"
          onClick={handleLogoutClick}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium text-charcoal/70 hover:text-rose-600 hover:bg-rose-50 transition-colors w-full text-left cursor-pointer group"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0 text-charcoal/40 group-hover:text-rose-500 transition-colors" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};
