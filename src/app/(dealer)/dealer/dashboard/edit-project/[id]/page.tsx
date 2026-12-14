"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { projectService } from "@/services";
import { ProjectForm, type ProjectFormValues } from "@/features/projects";
import { isOwnProject } from "@/lib/ownership";
import { useInvalidateMarketplace } from "@/hooks";
import { GlobalLoading } from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import type { Project } from "@/types";
import type { ProjectUpdateInput } from "@/lib/validation/project";

export default function EditProjectPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const { userEmail, userProfile, addLog } = useApp();
  const { invalidateProjects } = useInvalidateMarketplace();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setAccessDenied(false);
      try {
        const fetched = await projectService.getById(id);
        if (cancelled) return;
        if (!fetched || !isOwnProject(fetched, userProfile?.id)) {
          setAccessDenied(true);
          setProject(null);
        } else {
          setProject(fetched);
        }
      } catch {
        if (!cancelled) setAccessDenied(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, userProfile?.id]);

  if (loading) {
    return <GlobalLoading label="Loading project…" />;
  }

  if (accessDenied || !project) {
    return (
      <DashboardPage maxWidth="2xl" className="flex min-h-[50vh] flex-col items-center justify-center text-center">
        <div className="w-full max-w-sm rounded-3xl border border-sand bg-white/80 p-8">
          <p className="text-sm font-bold text-charcoal/50">Project not found or access denied.</p>
          <button
            type="button"
            onClick={() => router.back()}
            className="mt-4 w-full cursor-pointer rounded-xl bg-indigo py-2.5 text-xs font-black uppercase tracking-wider text-white"
          >
            ← Go Back
          </button>
        </div>
      </DashboardPage>
    );
  }

  const handleSubmit = async (data: ProjectFormValues) => {
    const payload: ProjectUpdateInput = {
      title: data.title,
      description: data.description,
      city: data.city,
      state: data.state,
      country: data.country,
      locality: data.locality,
      ownershipRole: data.ownershipRole,
      lifecycle: data.lifecycle,
      propertyTypes: data.propertyTypes as NonNullable<ProjectUpdateInput["propertyTypes"]>,
      configurations: data.configurations,
      priceFrom: data.priceFrom ?? null,
      priceTo: data.priceTo ?? null,
      sizeFrom: data.sizeFrom ?? null,
      sizeTo: data.sizeTo ?? null,
      amenities: data.amenities,
      images: data.images,
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      // RERA deferred for projects (still used on properties / dealer profile).
      reraId: null,
      reraApproved: false,
      possessionDate: data.possessionDate ?? null,
      launchDate: data.launchDate ?? null,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      status: data.status,
    };
    await projectService.update(project.id, payload);
    await invalidateProjects();
    addLog({
      action: "Project Updated",
      performedBy: userEmail,
      role: "Dealer",
      target: data.title,
    });
  };

  return (
    <DashboardPage>
      <ProjectForm mode="edit" initial={project} onSubmit={handleSubmit} />
    </DashboardPage>
  );
}
