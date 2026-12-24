"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { usePropertiesQuery, useProjectsQuery } from "@/hooks";
import { formatIndianCurrency } from "@/lib/format";
import {
  Building2,
  Edit2,
  FileText,
  FolderKanban,
  Plus,
} from "@/lib/icons/lucide";
import {
  Badge,
  DashboardPageHeader,
  EmptyState,
  ErrorState,
} from "@/components/ui";
import { DealerDraftsSkeleton } from "@/features/dealer/components/DealerDraftsSkeleton";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/constants/routes";
import { DashboardPage } from "@/components/layout/DashboardPage";

type DraftTab = "property" | "project";

function parseTab(value: string | null): DraftTab {
  return value === "project" ? "project" : "property";
}

export function DealerDraftsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = parseTab(searchParams.get("tab"));

  const propertiesQuery = usePropertiesQuery({ mine: true, limit: 100, offset: 0 });
  const projectsQuery = useProjectsQuery({ mine: true, limit: 100, offset: 0 });

  const propertyDrafts = useMemo(
    () => (propertiesQuery.data?.items ?? []).filter((p) => p.status === "Draft"),
    [propertiesQuery.data?.items]
  );
  const projectDrafts = useMemo(
    () => (projectsQuery.data?.items ?? []).filter((p) => p.status === "Draft"),
    [projectsQuery.data?.items]
  );

  const setTab = (next: DraftTab) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const loading =
    (propertiesQuery.isPending && !propertiesQuery.data) ||
    (projectsQuery.isPending && !projectsQuery.data);

  if (loading) return <DealerDraftsSkeleton />;

  if (propertiesQuery.isError || projectsQuery.isError) {
    return (
      <ErrorState
        title="Could not load drafts"
        message="Refresh and try again."
        onRetry={() => {
          void propertiesQuery.refetch();
          void projectsQuery.refetch();
        }}
      />
    );
  }

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="Inventory"
        title="Drafts"
        description="Unfinished properties and projects in one place — finish, then submit for review."
        actions={
          tab === "property" ? (
            <Link
              href={ROUTES.dealerAddProperty}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white"
            >
              <Plus className="h-4 w-4" />
              New property
            </Link>
          ) : (
            <Link
              href={ROUTES.dealerAddProject}
              className="inline-flex items-center gap-1.5 rounded-xl bg-terracotta px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white"
            >
              <Plus className="h-4 w-4" />
              New project
            </Link>
          )
        }
      />

      <div
        className="grid grid-cols-2 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Draft type"
      >
        {(
          [
            {
              id: "property" as const,
              label: "Property",
              count: propertyDrafts.length,
              icon: Building2,
            },
            {
              id: "project" as const,
              label: "Project",
              count: projectDrafts.length,
              icon: FolderKanban,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-[1.1rem] px-4 py-3.5 text-left transition-colors active:scale-[0.99]",
                active
                  ? "bg-indigo text-white shadow-md shadow-indigo/20"
                  : "text-charcoal/60 hover:bg-cream/80"
              )}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                <span className="text-[11px] font-black uppercase tracking-wider">
                  {item.label}
                </span>
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums",
                  active ? "bg-white/15" : "bg-indigo/5 text-indigo"
                )}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {tab === "property" ? (
        propertyDrafts.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-8 w-8 text-indigo/40" />}
            title="No property drafts"
            description="Save progress from Add Property as a draft while you gather photos, pin, and nearby landmarks."
          >
            <Link
              href={ROUTES.dealerAddProperty}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
            >
              <Plus className="h-4 w-4" />
              Start a property
            </Link>
          </EmptyState>
        ) : (
          <ul className="divide-y divide-indigo/5 overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-sm">
            {propertyDrafts.map((prop) => (
              <li key={prop.id}>
                <div className="flex items-center gap-4 px-5 py-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-indigo/8 bg-sand/40">
                    {prop.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={prop.images[0]} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-charcoal/25">
                        <Building2 className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-charcoal">{prop.title}</p>
                      <Badge status="Draft" size="sm">
                        Draft
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold text-charcoal/45">
                      {prop.locality || "Locality pending"}, {prop.city} · {prop.type}
                    </p>
                    {prop.price > 0 ? (
                      <p className="mt-1 text-xs font-bold text-indigo tabular-nums">
                        {formatIndianCurrency(prop.price, prop.purpose)}
                      </p>
                    ) : (
                      <p className="mt-1 text-[10px] font-semibold text-amber-700">
                        Price still needed before publish
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/dealer/dashboard/edit-property/${prop.id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo/15 px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-indigo hover:bg-indigo/5"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Continue
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : projectDrafts.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-8 w-8 text-indigo/40" />}
          title="No project drafts"
          description="Save a project draft while you finish inventory types, configurations, pricing, and photos."
        >
          <Link
            href={ROUTES.dealerAddProject}
            className="inline-flex items-center gap-1.5 rounded-xl bg-terracotta px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
          >
            <Plus className="h-4 w-4" />
            Start a project
          </Link>
        </EmptyState>
      ) : (
        <ul className="divide-y divide-indigo/5 overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-sm">
          {projectDrafts.map((project) => (
            <li key={project.id}>
              <div className="flex items-center gap-4 px-5 py-4">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-indigo/8 bg-sand/40">
                  {project.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={project.images[0]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-charcoal/25">
                      <FolderKanban className="h-5 w-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-charcoal">{project.title}</p>
                    <Badge status="Draft" size="sm">
                      Draft
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] font-semibold text-charcoal/45">
                    {project.locality || "Locality pending"}, {project.city} ·{" "}
                    {project.ownershipRole} · {project.lifecycle}
                  </p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-indigo/70">
                    {project.propertyTypes.length
                      ? project.propertyTypes.slice(0, 3).join(" · ")
                      : "Inventory types still needed"}
                  </p>
                </div>
                <Link
                  href={`/dealer/dashboard/edit-project/${project.id}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo/15 px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-indigo hover:bg-indigo/5"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Continue
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </DashboardPage>
  );
}

export default DealerDraftsPage;
