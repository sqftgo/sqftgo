"use client";

import React, { useEffect, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { platformService } from "@/services";
import type { PlatformSettings } from "@/types";
import {
  Alert,
  Button,
  DashboardPageHeader,
  FormField,
  GlobalLoading,
  PageLoader,
  Panel,
  Switch,
  TextInput,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";

type FormState = Omit<PlatformSettings, "updatedAt" | "updatedBy">;

type SettingsLane = "brand" | "listings" | "access";

const LANES: Array<{ id: SettingsLane; label: string; description: string }> = [
  { id: "brand", label: "Brand", description: "Identity & support" },
  { id: "listings", label: "Listings", description: "Quotas & rules" },
  { id: "access", label: "Access", description: "Site availability" },
];

const emptyForm: FormState = {
  siteName: "SqftGo",
  tagline: "",
  supportEmail: null,
  supportPhone: null,
  maintenanceMode: false,
  requireListingApproval: true,
  allowUserListings: true,
  maxListingsPerDealer: null,
  maxListingsPerUser: 3,
  currencyCode: "INR",
  analyticsMeasurementId: null,
  priceRanges: null,
};

function parseLane(value: string | null): SettingsLane {
  if (value === "listings" || value === "access") return value;
  return "brand";
}

export default function AdminSettingsPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading settings…" />}>
      <SettingsContent />
    </React.Suspense>
  );
}

function SettingsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lane = parseLane(searchParams.get("lane"));
  const { addLog, userEmail } = useApp();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [meta, setMeta] = useState<{ updatedAt: string; updatedBy: string | null } | null>(
    null
  );

  const setLane = (next: SettingsLane) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "brand") params.delete("lane");
    else params.set("lane", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const settings = await platformService.getSettings();
        if (cancelled) return;
        setForm({
          siteName: settings.siteName,
          tagline: settings.tagline,
          supportEmail: settings.supportEmail,
          supportPhone: settings.supportPhone,
          maintenanceMode: settings.maintenanceMode,
          requireListingApproval: settings.requireListingApproval,
          allowUserListings: settings.allowUserListings,
          maxListingsPerDealer: settings.maxListingsPerDealer,
          maxListingsPerUser: settings.maxListingsPerUser,
          currencyCode: settings.currencyCode,
          analyticsMeasurementId: settings.analyticsMeasurementId,
          priceRanges: settings.priceRanges,
        });
        setMeta({ updatedAt: settings.updatedAt, updatedBy: settings.updatedBy });
      } catch (err) {
        if (!cancelled) {
          handleClientError(err, { fallback: "Unable to load settings" });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await platformService.updateSettings({
        ...form,
        supportEmail: form.supportEmail?.trim() || null,
        supportPhone: form.supportPhone?.trim() || null,
        analyticsMeasurementId: form.analyticsMeasurementId?.trim() || null,
        maxListingsPerDealer:
          form.maxListingsPerDealer && form.maxListingsPerDealer > 0
            ? form.maxListingsPerDealer
            : 3,
        maxListingsPerUser: form.maxListingsPerUser > 0 ? form.maxListingsPerUser : 2,
      });
      setForm({
        siteName: updated.siteName,
        tagline: updated.tagline,
        supportEmail: updated.supportEmail,
        supportPhone: updated.supportPhone,
        maintenanceMode: updated.maintenanceMode,
        requireListingApproval: updated.requireListingApproval,
        allowUserListings: updated.allowUserListings,
        maxListingsPerDealer: updated.maxListingsPerDealer,
        maxListingsPerUser: updated.maxListingsPerUser,
        currencyCode: updated.currencyCode,
        analyticsMeasurementId: updated.analyticsMeasurementId,
        priceRanges: updated.priceRanges,
      });
      setMeta({ updatedAt: updated.updatedAt, updatedBy: updated.updatedBy });
      addLog({
        action: "Platform settings updated",
        performedBy: userEmail,
        role: "Admin",
        target: "platform_settings",
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to save settings" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow="Platform"
        title="Settings"
        description="Site identity, listing quotas, and access policy. Changes apply immediately."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => void handleSave()}
            disabled={saving || loading}
          >
            {saving ? "Saving…" : "Save settings"}
          </Button>
        }
      />

      <div
        className="grid grid-cols-3 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Settings sections"
      >
        {LANES.map((item) => {
          const active = lane === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setLane(item.id)}
              className={cn(
                "rounded-[1.1rem] px-3 py-3 text-left transition-colors active:scale-[0.99]",
                active
                  ? "bg-terracotta text-white shadow-md shadow-terracotta/20"
                  : "text-charcoal/60 hover:bg-cream/80 hover:text-charcoal"
              )}
            >
              <span className="text-[11px] font-black uppercase tracking-wider">
                {item.label}
              </span>
              <p
                className={cn(
                  "mt-1 text-[10px] font-semibold leading-snug",
                  active ? "text-white/70" : "text-charcoal/40"
                )}
              >
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      {error ? (
        <Alert
          variant="danger"
          title="Settings error"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}
      {saved ? (
        <Alert
          variant="success"
          title="Settings saved"
          description="Platform configuration updated."
          onDismiss={() => setSaved(false)}
        />
      ) : null}

      {loading ? (
        <GlobalLoading label="Loading settings…" />
      ) : (
        <>
          <div className="rounded-[1.35rem] border border-indigo/10 bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-xs font-semibold text-charcoal/50">
              {meta?.updatedAt
                ? `Last updated ${new Date(meta.updatedAt).toLocaleString("en-IN")}${
                    meta.updatedBy ? ` · ${meta.updatedBy}` : ""
                  }`
                : "Singleton platform config"}
            </p>
          </div>

          {lane === "brand" ? (
            <Panel
              title="Brand & support"
              description="Public site name, tagline, and contact details."
              padding="lg"
              rounded="3xl"
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FormField label="Site name" required>
                    <TextInput
                      value={form.siteName}
                      onChange={(e) => setField("siteName", e.target.value)}
                    />
                  </FormField>
                  <FormField label="Currency code" required>
                    <TextInput
                      value={form.currencyCode}
                      onChange={(e) =>
                        setField("currencyCode", e.target.value.toUpperCase())
                      }
                      maxLength={3}
                    />
                  </FormField>
                </div>
                <FormField label="Tagline" required>
                  <TextInput
                    value={form.tagline}
                    onChange={(e) => setField("tagline", e.target.value)}
                  />
                </FormField>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FormField label="Support email">
                    <TextInput
                      type="email"
                      value={form.supportEmail ?? ""}
                      onChange={(e) => setField("supportEmail", e.target.value || null)}
                    />
                  </FormField>
                  <FormField label="Support phone">
                    <TextInput
                      value={form.supportPhone ?? ""}
                      onChange={(e) => setField("supportPhone", e.target.value || null)}
                    />
                  </FormField>
                </div>
                <FormField label="Analytics measurement ID">
                  <TextInput
                    value={form.analyticsMeasurementId ?? ""}
                    onChange={(e) =>
                      setField("analyticsMeasurementId", e.target.value || null)
                    }
                    placeholder="G-XXXXXXXX"
                  />
                </FormField>
              </div>
            </Panel>
          ) : null}

          {lane === "listings" ? (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <Panel
                title="Listing quotas"
                description="Free slots before paid packs apply."
                padding="lg"
                rounded="3xl"
              >
                <div className="space-y-4">
                  <FormField
                    label="Free listings per dealer"
                    hint="Paid packs add extra slots beyond this free quota."
                  >
                    <TextInput
                      type="number"
                      min={1}
                      value={form.maxListingsPerDealer ?? 3}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        setField("maxListingsPerDealer", raw ? Number(raw) : 3);
                      }}
                      placeholder="3"
                    />
                  </FormField>
                  <p className="text-[11px] font-semibold text-charcoal/45">
                    Manage packs under{" "}
                    <Link
                      href={`${ROUTES.adminSubscription}?lane=dealers`}
                      className="font-bold text-terracotta hover:underline"
                    >
                      Catalog → Subscription → Dealers
                    </Link>
                    .
                  </p>
                  <FormField
                    label="Max listings per client"
                    hint="Cap for normal users who can post listings."
                  >
                    <TextInput
                      type="number"
                      min={1}
                      max={20}
                      value={form.maxListingsPerUser}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        setField("maxListingsPerUser", raw ? Number(raw) : 3);
                      }}
                    />
                  </FormField>
                </div>
              </Panel>

              <Panel
                title="Listing policy"
                description="Who can submit inventory and whether review is required."
                padding="lg"
                rounded="3xl"
              >
                <div className="space-y-4">
                  <SettingsToggle
                    title="Require listing approval"
                    description="Brokers and clients submit for review before listings go live."
                    checked={form.requireListingApproval}
                    onChange={(v) => setField("requireListingApproval", v)}
                  />
                  <SettingsToggle
                    title="Allow client listings"
                    description="Signed-in users can submit up to the client listing limit."
                    checked={form.allowUserListings}
                    onChange={(v) => setField("allowUserListings", v)}
                  />
                </div>
              </Panel>
            </div>
          ) : null}

          {lane === "access" ? (
            <Panel
              title="Site access"
              description="Visitor-facing availability controls."
              padding="lg"
              rounded="3xl"
            >
              <SettingsToggle
                title="Maintenance mode"
                description="Show maintenance messaging to visitors when enabled."
                checked={form.maintenanceMode}
                onChange={(v) => setField("maintenanceMode", v)}
                danger
              />
            </Panel>
          ) : null}

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="min-w-40"
            >
              {saving ? "Saving…" : "Save settings"}
            </Button>
          </div>
        </>
      )}
    </DashboardPage>
  );
}

function SettingsToggle({
  title,
  description,
  checked,
  onChange,
  danger = false,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  danger?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 rounded-2xl border px-4 py-3.5",
        danger && checked
          ? "border-rose-500/20 bg-rose-500/5"
          : "border-indigo/10 bg-sand/25"
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-bold text-charcoal">{title}</p>
        <p className="mt-0.5 text-xs font-semibold leading-relaxed text-charcoal/50">
          {description}
        </p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        accent="terracotta"
        aria-label={title}
        className="mt-0.5 shrink-0"
      />
    </div>
  );
}
