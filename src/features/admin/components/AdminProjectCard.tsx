"use client";

import React from "react";
import type { Project } from "@/types";
import {
  CheckCircle2,
  FolderKanban,
  MapPin,
  MoreVertical,
  Star,
  Trash2,
  User,
  XCircle,
} from "@/lib/icons/lucide";
import { Badge, CustomSelect, DropdownMenu } from "@/components/ui";
import { formatIndianCurrency } from "@/lib/format";
import { cn } from "@/lib/cn";

const PROJECT_STATUS_OPTIONS = [
  { label: "Active", value: "Active" },
  { label: "Pending Review", value: "Pending Review" },
  { label: "Sold", value: "Sold" },
];

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80";

export type AdminProjectCardProps = {
  project: Project;
  busy?: boolean;
  onApprove: () => void;
  onSendToReview: () => void;
  onToggleFeatured: () => void;
  onReject: () => void;
  onDelete: () => void;
  onStatusChange?: (status: Project["status"]) => void;
  className?: string;
};

function formatProjectPrice(project: Project) {
  if (project.priceFrom == null && project.priceTo == null) return "On request";
  if (project.priceFrom != null && project.priceTo != null) {
    return `${formatIndianCurrency(project.priceFrom, "buy")} – ${formatIndianCurrency(project.priceTo, "buy")}`;
  }
  if (project.priceFrom != null) {
    return `From ${formatIndianCurrency(project.priceFrom, "buy")}`;
  }
  return `Up to ${formatIndianCurrency(project.priceTo!, "buy")}`;
}

function statusHint(status: Project["status"]) {
  if (status === "Active") return "Live on marketplace";
  if (status === "Pending Review") return "Awaiting approval";
  if (status === "Rejected") return "Needs dealer changes";
  if (status === "Sold") return "Marked sold";
  return status;
}

export function AdminProjectCard({
  project,
  busy = false,
  onApprove,
  onSendToReview,
  onToggleFeatured,
  onReject,
  onDelete,
  onStatusChange,
  className,
}: AdminProjectCardProps) {
  const image = project.images?.[0] || FALLBACK_IMG;
  const typePreview = project.propertyTypes.slice(0, 2).join(" · ") || "Mixed inventory";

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
          <Badge status={project.status} size="sm" className="bg-white/95 shadow-sm">
            {project.status}
          </Badge>
          {project.featured ? (
            <Badge tone="warning" size="sm" className="bg-white/95 shadow-sm">
              Featured
            </Badge>
          ) : null}
        </div>

        <div className="absolute bottom-3 left-3 right-3">
          <p className="line-clamp-1 font-serif text-xl font-black tabular-nums text-white drop-shadow-sm">
            {formatProjectPrice(project)}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 p-5">
        <div>
          <p className="text-[9px] font-black uppercase tracking-widest text-terracotta/70">
            {project.ownershipRole} · {project.lifecycle}
          </p>
          <h3 className="mt-1 line-clamp-2 font-serif text-lg font-black leading-snug text-charcoal">
            {project.title}
          </h3>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-charcoal/50">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-terracotta/60" />
            <span className="truncate">
              {project.locality}, {project.city}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-charcoal/55">
          <span className="inline-flex items-center gap-1 rounded-lg bg-sand/50 px-2 py-1">
            <User className="h-3 w-3 text-charcoal/35" />
            {project.contactName}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-sand/50 px-2 py-1">
            <FolderKanban className="h-3 w-3 text-charcoal/35" />
            {typePreview}
          </span>
          {project.configurations.length > 0 ? (
            <span className="rounded-lg bg-sand/50 px-2 py-1">
              {project.configurations.slice(0, 2).join(", ")}
              {project.configurations.length > 2
                ? ` +${project.configurations.length - 2}`
                : ""}
            </span>
          ) : null}
        </div>

        {project.status === "Rejected" && project.rejectionReason ? (
          <p className="line-clamp-3 rounded-xl border border-rose-500/15 bg-rose-500/5 px-3 py-2 text-[10px] font-semibold leading-relaxed text-rose-600">
            Rejected: {project.rejectionReason}
          </p>
        ) : null}

        <div className="mt-auto space-y-3 border-t border-indigo/5 pt-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[9px] font-black uppercase tracking-wider text-charcoal/35">
                Status
              </p>
              <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-wider text-charcoal/50">
                {statusHint(project.status)}
              </p>
            </div>
            <CustomSelect
              options={
                project.status === "Rejected"
                  ? [...PROJECT_STATUS_OPTIONS, { label: "Rejected", value: "Rejected" }]
                  : PROJECT_STATUS_OPTIONS
              }
              value={project.status === "Rejected" ? "Rejected" : project.status}
              onChange={(value) => {
                const next = value as Project["status"];
                if (next === "Rejected") {
                  onReject();
                  return;
                }
                if (onStatusChange) {
                  onStatusChange(next);
                  return;
                }
                if (next === "Active") onApprove();
                if (next === "Pending Review") onSendToReview();
              }}
              accent="terracotta"
              disabled={busy || project.status === "Rejected"}
              className="w-[9.5rem] shrink-0"
              buttonClassName="bg-white border border-indigo/12 text-[10px] font-black uppercase tracking-wider text-charcoal px-3 py-2 rounded-full shadow-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy || project.status === "Active"}
              onClick={onApprove}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-500/20 bg-emerald-50 py-2.5 text-center text-[10px] font-black uppercase tracking-wider text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve
            </button>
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
                  label: project.featured ? "Remove featured" : "Mark featured",
                  onClick: onToggleFeatured,
                  icon: Star,
                  disabled: busy,
                },
                {
                  id: "review",
                  label: "Send to For Review",
                  onClick: onSendToReview,
                  icon: XCircle,
                  disabled: busy || project.status === "Pending Review",
                },
                {
                  id: "reject",
                  label: "Reject…",
                  onClick: onReject,
                  icon: XCircle,
                  disabled: busy,
                },
                {
                  id: "delete",
                  label: "Delete project",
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

export default AdminProjectCard;
