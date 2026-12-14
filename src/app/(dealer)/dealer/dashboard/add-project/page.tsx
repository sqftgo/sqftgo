"use client";

import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { ProjectForm, type ProjectFormValues } from "@/features/projects";
import { projectService } from "@/services";
import { useInvalidateMarketplace } from "@/hooks";
import type { ProjectCreateInput } from "@/lib/validation/project";
import { ROUTES } from "@/constants/routes";
import { DashboardPage } from "@/components/layout/DashboardPage";
import {
  Building2,
  CalendarDays,
  FileText,
  Image as ImageIcon,
  IndianRupee,
} from "@/lib/icons/lucide";

const REQUIRED = [
  {
    icon: Building2,
    title: "Inventory types + configs",
    body: "At least one property type and one configuration (e.g. 2 BHK, Shop).",
  },
  {
    icon: IndianRupee,
    title: "Price range",
    body: "Set price from and/or to — “on request” alone is not enough to submit.",
  },
  {
    icon: CalendarDays,
    title: "Launch or possession",
    body: "Buyers need a timeline date on the public project profile.",
  },
  {
    icon: ImageIcon,
    title: "Project photos",
    body: "Upload real site / elevation photos before submitting for review.",
  },
] as const;

export default function AddProjectPage() {
  const { addLog, userEmail, userName, userProfile } = useApp();
  const { invalidateProjects } = useInvalidateMarketplace();

  const handleSubmit = async (data: ProjectFormValues) => {
    const payload: ProjectCreateInput = {
      title: data.title,
      description: data.description,
      city: data.city,
      state: data.state,
      country: data.country,
      locality: data.locality,
      ownershipRole: data.ownershipRole,
      lifecycle: data.lifecycle,
      propertyTypes: data.propertyTypes as ProjectCreateInput["propertyTypes"],
      configurations: data.configurations,
      priceFrom: data.priceFrom ?? null,
      priceTo: data.priceTo ?? null,
      sizeFrom: data.sizeFrom ?? null,
      sizeTo: data.sizeTo ?? null,
      amenities: data.amenities,
      images: data.images,
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      reraId: null,
      reraApproved: false,
      possessionDate: data.possessionDate ?? null,
      launchDate: data.launchDate ?? null,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      status: data.status,
    };
    await projectService.create(payload);
    await invalidateProjects();
    addLog({
      action: data.status === "Draft" ? "Project Draft Saved" : "Project Submitted",
      performedBy: userEmail,
      role: "Dealer",
      target: data.title,
    });
  };

  return (
    <DashboardPage className="space-y-5">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-terracotta/5 px-5 py-6 shadow-[0_18px_40px_-28px_rgba(28,36,64,0.4)] sm:px-8 sm:py-7">
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-terracotta">
              Project accuracy
            </p>
            <h1 className="mt-2 font-serif text-2xl font-black tracking-tight text-indigo text-balance sm:text-3xl">
              Add Project
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              Capture role, lifecycle, inventory, pricing, timeline, and photos so the project
              listing is complete before admin review. Drafts can stay incomplete — publish cannot.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`${ROUTES.dealerDrafts}?tab=project`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo/15 bg-white px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-indigo hover:bg-indigo/5"
            >
              <FileText className="h-3.5 w-3.5" />
              Project drafts
            </Link>
            <Link
              href={ROUTES.dealerProjects}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo/10 px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-charcoal/60 hover:bg-cream"
            >
              My Projects
            </Link>
          </div>
        </div>

        <div className="relative mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {REQUIRED.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-indigo/8 bg-white/75 px-4 py-3.5"
              >
                <div className="flex items-center gap-2 text-terracotta">
                  <Icon className="h-4 w-4" />
                  <p className="text-[11px] font-black uppercase tracking-wider text-indigo">
                    {item.title}
                  </p>
                </div>
                <p className="mt-1.5 text-[11px] font-semibold leading-relaxed text-charcoal/50">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <ProjectForm
        mode="create"
        defaultContactName={userProfile?.name || userName || undefined}
        defaultContactPhone={userProfile?.phone || undefined}
        onSubmit={handleSubmit}
      />
    </DashboardPage>
  );
}
