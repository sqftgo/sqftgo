"use client";

import React from "react";
import Link from "next/link";
import type { Property } from "@/types";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MoreVertical,
  Star,
  Trash2,
  XCircle,
} from "@/lib/icons/lucide";
import { Badge, CustomSelect, DropdownMenu } from "@/components/ui";
import { formatIndianCurrency } from "@/lib/format";
import { cn } from "@/lib/cn";

const PROPERTY_STATUS_OPTIONS = [
  { label: "Active", value: "Active" },
  { label: "Pending Review", value: "Pending Review" },
  { label: "Sold", value: "Sold" },
  { label: "Rented", value: "Rented" },
];

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80";

export type AdminPropertyCardProps = {
  property: Property;
  busy?: boolean;
  onApprove: () => void;
  onSendToReview: () => void;
  onToggleFeatured: () => void;
  onStatusChange: (status: Property["status"]) => void;
  onDelete: () => void;
  className?: string;
};

function purposeLabel(purpose: Property["purpose"]) {
  return purpose === "rent" || purpose === "lease" ? "Rent" : "Sale";
}

function statusHint(status: Property["status"]) {
  if (status === "Active") return "Live on marketplace";
  if (status === "Pending Review") return "Awaiting approval";
  if (status === "Rejected") return "Needs dealer changes";
  if (status === "Sold") return "Marked sold";
  if (status === "Rented") return "Marked rented";
  return status;
}

export function AdminPropertyCard({
  property,
  busy = false,
  onApprove,
  onSendToReview,
  onToggleFeatured,
  onStatusChange,
  onDelete,
  className,
}: AdminPropertyCardProps) {
  const image = property.images?.[0] || FALLBACK_IMG;

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)] transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(28,36,64,0.45)]",
        className
      )}
    >
      <div className="relative h-48 overflow-hidden bg-sand/35">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt=""
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/50 via-transparent to-charcoal/10" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge status={property.status} size="sm" className="bg-white/95 shadow-sm">
            {property.status}
          </Badge>
          {property.featured ? (
            <Badge tone="warning" size="sm" className="bg-white/95 shadow-sm">
              Featured
            </Badge>
          ) : null}
        </div>

        <div className="absolute bottom-3 left-3 right-3">
          <p className="font-serif text-2xl font-black tabular-nums text-white drop-shadow-sm">
            {formatIndianCurrency(property.price, property.purpose)}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 p-5">
        <div>
          <p className="text-[9px] font-black uppercase tracking-widest text-terracotta/70">
            {property.type} · {purposeLabel(property.purpose)}
          </p>
          <h3 className="mt-1 line-clamp-2 font-serif text-lg font-black leading-snug text-charcoal">
            {property.title}
          </h3>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-charcoal/50">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta/60" />
            <span className="truncate">
              {property.locality ? `${property.locality}, ` : ""}
              {property.city}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-charcoal/55">
          <span className="inline-flex items-center gap-1 rounded-lg bg-sand/50 px-2 py-1">
            <Building2 className="h-3 w-3 text-charcoal/35" />
            {property.ownerName}
          </span>
          {property.bhk ? (
            <span className="rounded-lg bg-sand/50 px-2 py-1">{property.bhk} BHK</span>
          ) : null}
          {property.size ? (
            <span className="rounded-lg bg-sand/50 px-2 py-1">{property.size} sqft</span>
          ) : null}
        </div>

        {property.status === "Rejected" && property.rejectionReason ? (
          <p className="line-clamp-3 rounded-xl border border-rose-500/15 bg-rose-500/5 px-3 py-2 text-[10px] font-semibold leading-relaxed text-rose-600">
            Rejected: {property.rejectionReason}
          </p>
        ) : null}

        <div className="mt-auto space-y-3 border-t border-indigo/5 pt-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[9px] font-black uppercase tracking-wider text-charcoal/35">
                Status
              </p>
              <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-wider text-charcoal/50">
                {statusHint(property.status)}
              </p>
            </div>
            <CustomSelect
              options={
                property.status === "Rejected"
                  ? [...PROPERTY_STATUS_OPTIONS, { label: "Rejected", value: "Rejected" }]
                  : PROPERTY_STATUS_OPTIONS
              }
              value={property.status === "Rejected" ? "Rejected" : property.status}
              onChange={(value) => onStatusChange(value as Property["status"])}
              accent="terracotta"
              disabled={busy || property.status === "Rejected"}
              className="w-[9.5rem] shrink-0"
              buttonClassName="bg-white border border-indigo/12 text-[10px] font-black uppercase tracking-wider text-charcoal px-3 py-2 rounded-full shadow-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/property/${property.id}`}
              target="_blank"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo/8 bg-sand/25 py-2.5 text-center text-[10px] font-black uppercase tracking-wider text-charcoal transition-colors hover:bg-indigo/5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {property.status === "Active" ? "View live" : "Preview"}
            </Link>
            <DropdownMenu
              accent="terracotta"
              align="right"
              placement="auto"
              className="shrink-0"
              trigger={
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-terracotta/20 bg-terracotta/5 px-3.5 py-2.5 text-[10px] font-black uppercase tracking-wider text-terracotta transition-all hover:bg-terracotta hover:text-white"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                  Manage
                </button>
              }
              items={[
                {
                  id: "feature",
                  label: property.featured ? "Remove featured" : "Mark featured",
                  onClick: onToggleFeatured,
                  icon: Star,
                  disabled: busy,
                },
                {
                  id: "approve",
                  label: "Approve listing",
                  onClick: onApprove,
                  icon: CheckCircle2,
                  disabled: busy || property.status === "Active",
                },
                {
                  id: "review",
                  label: "Send to For Review",
                  onClick: onSendToReview,
                  icon: XCircle,
                  disabled: busy || property.status === "Pending Review",
                },
                {
                  id: "delete",
                  label: "Delete listing",
                  onClick: onDelete,
                  icon: Trash2,
                  variant: "danger",
                  dividerBefore: true,
                },
              ]}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export default AdminPropertyCard;
