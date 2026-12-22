"use client";

import React, { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  CustomSelect,
  EmptyState,
  FormField,
  GlobalLoading,
  Panel,
  TextInput,
} from "@/components/ui";
import { servicePlatformService } from "@/services";
import type { ServiceWebsitePromotionPlan } from "@/types";
import { Sparkles } from "@/lib/icons/lucide";

type PlanDraft = {
  slug: string;
  name: string;
  description: string;
  priceInr: number;
  billingType: "one_time" | "recurring";
  durationDays: number;
};

const emptyPlan: PlanDraft = {
  slug: "",
  name: "",
  description: "",
  priceInr: 499,
  billingType: "one_time",
  durationDays: 30,
};

/** Service-provider website promotion plan catalog. */
export function ServiceSubscriptionPanel() {
  const [plans, setPlans] = useState<ServiceWebsitePromotionPlan[]>([]);
  const [draft, setDraft] = useState(emptyPlan);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    const planRes = await servicePlatformService.adminListWebsitePlans();
    setPlans(planRes.items);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await refresh();
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const createPlan = async () => {
    setSaving(true);
    setError(null);
    try {
      await servicePlatformService.adminCreateWebsitePlan({
        ...draft,
        isActive: true,
        sortOrder: (plans[plans.length - 1]?.sortOrder ?? 0) + 10,
      });
      setDraft(emptyPlan);
      setNotice("Plan created.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create plan");
    } finally {
      setSaving(false);
    }
  };

  const togglePlan = async (plan: ServiceWebsitePromotionPlan) => {
    setError(null);
    try {
      await servicePlatformService.adminPatchWebsitePlan(plan.id, {
        isActive: !plan.isActive,
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update plan");
    }
  };

  if (loading) {
    return <GlobalLoading label="Loading service pricing…" />;
  }

  return (
    <div className="space-y-5">
      <div className="rounded-[1.35rem] border border-indigo/10 bg-white/80 px-4 py-3 shadow-sm">
        <p className="text-xs font-semibold text-charcoal/50">
          Website promotion packages service providers can purchase for a Visit Website button.
        </p>
      </div>

      {error ? (
        <Alert variant="danger" title="Error" description={error} onDismiss={() => setError(null)} />
      ) : null}
      {notice ? (
        <Alert
          variant="success"
          title="Done"
          description={notice}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {plans.length === 0 ? (
            <EmptyState
              title="No plans yet"
              description="Create the first website promotion package for service providers."
              icon={<Sparkles className="h-8 w-8 text-terracotta/40" />}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {plans.map((p) => (
                <article
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)]"
                >
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-base font-black text-charcoal">
                          {p.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] font-semibold text-charcoal/45">
                          {p.slug}
                        </p>
                      </div>
                      <Badge tone={p.isActive ? "success" : "neutral"} size="sm">
                        {p.isActive ? "active" : "off"}
                      </Badge>
                    </div>
                    <p className="font-serif text-2xl font-black tabular-nums text-indigo">
                      ₹{(p.pricePaise / 100).toFixed(0)}
                    </p>
                    <p className="text-xs font-semibold text-charcoal/55">
                      {p.durationDays} days · {p.billingType.replace("_", " ")}
                    </p>
                    {p.description ? (
                      <p className="line-clamp-2 text-[11px] font-semibold text-charcoal/45">
                        {p.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="border-t border-indigo/5 bg-sand/30 px-5 py-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => void togglePlan(p)}
                    >
                      {p.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <Panel
          className="space-y-4 xl:col-span-5"
          padding="lg"
          rounded="3xl"
          title="Create plan"
          description="One-time or recurring website promo package for service providers."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Slug">
              <TextInput
                value={draft.slug}
                onChange={(e) => setDraft((d) => ({ ...d, slug: e.target.value }))}
                placeholder="website-promo-60"
              />
            </FormField>
            <FormField label="Name">
              <TextInput
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              />
            </FormField>
            <FormField label="Price (INR)">
              <TextInput
                type="number"
                value={String(draft.priceInr)}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, priceInr: Number(e.target.value) || 0 }))
                }
              />
            </FormField>
            <FormField label="Duration (days)">
              <TextInput
                type="number"
                value={String(draft.durationDays)}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    durationDays: Number(e.target.value) || 1,
                  }))
                }
              />
            </FormField>
            <FormField label="Billing type">
              <CustomSelect
                options={[
                  { label: "One-time", value: "one_time" },
                  { label: "Recurring", value: "recurring" },
                ]}
                value={draft.billingType}
                onChange={(v) =>
                  setDraft((d) => ({
                    ...d,
                    billingType: v as "one_time" | "recurring",
                  }))
                }
                accent="terracotta"
                buttonClassName="bg-cream border border-sand text-sm font-semibold px-3 py-2.5 rounded-xl"
              />
            </FormField>
            <FormField label="Description">
              <TextInput
                value={draft.description}
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              />
            </FormField>
          </div>
          <Button type="button" loading={saving} onClick={() => void createPlan()}>
            Create plan
          </Button>
        </Panel>
      </div>
    </div>
  );
}
