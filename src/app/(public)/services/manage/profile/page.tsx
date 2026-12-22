"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { findMyServiceProfile } from "@/features/services";
import { servicePlatformService } from "@/services";
import type {
  DirectoryProfile,
  DirectorySocialLinks,
  ServicePortfolioImage,
  ServiceType,
  ServiceVerification,
} from "@/types";
import {
  Alert,
  Badge,
  Button,
  CustomSelect,
  FormField,
  Panel,
  Switch,
  TextArea,
  TextInput,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { useActiveCities } from "@/hooks/useActiveCities";
import { ROUTES } from "@/constants/routes";
import { serviceProfilePath } from "@/lib/services/public-profile-path";
import { cn } from "@/lib/cn";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Globe,
  Image as ImageIcon,
  MapPin,
  Save,
  ShieldCheck,
  Trash2,
  User,
  ExternalLink,
} from "@/lib/icons/lucide";

const TABS = [
  { id: "Preview", label: "Preview", description: "Public view", icon: Eye },
  { id: "Personal", label: "Personal", description: "Owner & contact", icon: User },
  { id: "Business", label: "Business", description: "Firm & location", icon: Building2 },
  { id: "Branding", label: "Branding", description: "Logo & cover", icon: ImageIcon },
  { id: "Services", label: "Services", description: "Offers & hours", icon: Globe },
  { id: "Portfolio", label: "Portfolio", description: "Work gallery", icon: ImageIcon },
  { id: "Social", label: "Social", description: "Links & reach", icon: ExternalLink },
  { id: "Verify", label: "Verify", description: "Trust badge", icon: ShieldCheck },
] as const;

type TabId = (typeof TABS)[number]["id"];

type ProfileForm = {
  firmName: string;
  ownerName: string;
  email: string;
  mobile: string;
  city: string;
  address: string;
  serviceTypeId: string;
  intro: string;
  description: string;
  experience: string;
  teamSize: string;
  servicesOffered: string[];
  customService: string;
  logoUrl: string;
  coverImageUrl: string;
  hoursWeekdays: string;
  hoursSaturday: string;
  hoursSunday: string;
  listingActive: boolean;
  facebook: string;
  instagram: string;
  linkedin: string;
  twitter: string;
  youtube: string;
  whatsapp: string;
};

function emptyForm(email = ""): ProfileForm {
  return {
    firmName: "",
    ownerName: "",
    email,
    mobile: "",
    city: "",
    address: "",
    serviceTypeId: "",
    intro: "",
    description: "",
    experience: "",
    teamSize: "",
    servicesOffered: [],
    customService: "",
    logoUrl: "",
    coverImageUrl: "",
    hoursWeekdays: "9:30 AM – 7:30 PM",
    hoursSaturday: "10:00 AM – 6:00 PM",
    hoursSunday: "Closed / By Appointment",
    listingActive: true,
    facebook: "",
    instagram: "",
    linkedin: "",
    twitter: "",
    youtube: "",
    whatsapp: "",
  };
}

function formFromProfile(profile: DirectoryProfile, emailFallback: string): ProfileForm {
  const social = profile.socialLinks || {};
  return {
    firmName: profile.firmName || "",
    ownerName: profile.ownerName || "",
    email: profile.email || emailFallback,
    mobile: profile.mobile || "",
    city: profile.city || "",
    address: profile.address || "",
    serviceTypeId: profile.serviceTypeId || "",
    intro: profile.intro || "",
    description: profile.description || "",
    experience: profile.experience || "",
    teamSize: profile.teamSize != null ? String(profile.teamSize) : "",
    servicesOffered: profile.servicesOffered || [],
    customService: "",
    logoUrl: profile.logoUrl || "",
    coverImageUrl: profile.coverImageUrl || "",
    hoursWeekdays: profile.businessHours?.weekdays || "9:30 AM – 7:30 PM",
    hoursSaturday: profile.businessHours?.saturday || "10:00 AM – 6:00 PM",
    hoursSunday: profile.businessHours?.sunday || "Closed / By Appointment",
    listingActive: profile.listingActive ?? true,
    facebook: social.facebook || "",
    instagram: social.instagram || "",
    linkedin: social.linkedin || "",
    twitter: social.twitter || "",
    youtube: social.youtube || "",
    whatsapp: social.whatsapp || "",
  };
}

export default function ServiceManageProfilePage() {
  const {
    directoryProfiles,
    updateDirectoryProfile,
    userProfile,
    userEmail,
  } = useApp();
  const { cityOptionsWithoutAll, locationsReady } = useActiveCities();

  const profile = useMemo(
    () => findMyServiceProfile(directoryProfiles, userProfile?.id, userEmail),
    [directoryProfiles, userProfile?.id, userEmail]
  );

  const [activeTab, setActiveTab] = useState<TabId>("Personal");
  const [form, setForm] = useState<ProfileForm>(() => emptyForm(userEmail || ""));
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [portfolio, setPortfolio] = useState<ServicePortfolioImage[]>([]);
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [portfolioCaption, setPortfolioCaption] = useState("");
  const [verification, setVerification] = useState<ServiceVerification | null>(null);
  const [regId, setRegId] = useState("");
  const [ownerNotes, setOwnerNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setForm(formFromProfile(profile, userEmail || ""));
  }, [profile, userEmail]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const types = await servicePlatformService.listServiceTypes();
        if (!cancelled) setServiceTypes(types.filter((t) => t.active));
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    void (async () => {
      try {
        const [port, v] = await Promise.all([
          servicePlatformService.listPortfolio(profile.id),
          servicePlatformService.getMyVerification(),
        ]);
        if (cancelled) return;
        setPortfolio(port.items);
        setVerification(v);
        if (v?.businessRegistrationId) setRegId(v.businessRegistrationId);
        if (v?.ownerNotes) setOwnerNotes(v.ownerNotes);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile]);

  const set = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const serviceTypeOptions = useMemo(
    () => serviceTypes.map((t) => ({ label: t.name, value: t.id })),
    [serviceTypes]
  );

  const selectedTypeName = useMemo(() => {
    const match = serviceTypes.find((t) => t.id === form.serviceTypeId);
    return match?.name || profile?.category || "";
  }, [serviceTypes, form.serviceTypeId, profile?.category]);

  const completeness = useMemo(() => {
    const checks = [
      Boolean(form.firmName.trim()),
      Boolean(form.ownerName.trim()),
      Boolean(form.mobile.trim()),
      Boolean(form.city.trim()),
      Boolean(form.intro.trim() || form.description.trim().length > 40),
      Boolean(form.logoUrl.trim() || form.coverImageUrl.trim()),
      form.servicesOffered.length > 0,
      Boolean(form.address.trim()),
      verification?.status === "approved" || verification?.status === "pending",
      portfolio.length > 0,
    ];
    const done = checks.filter(Boolean).length;
    return { done, total: checks.length, pct: Math.round((done / checks.length) * 100) };
  }, [form, verification?.status, portfolio.length]);

  const handleSave = async () => {
    if (!profile || busy) return;
    setBusy(true);
    setError(null);
    try {
      const socialLinks: DirectorySocialLinks = {
        facebook: form.facebook.trim() || undefined,
        instagram: form.instagram.trim() || undefined,
        linkedin: form.linkedin.trim() || undefined,
        twitter: form.twitter.trim() || undefined,
        youtube: form.youtube.trim() || undefined,
        whatsapp: form.whatsapp.trim() || undefined,
      };

      const payload: Parameters<typeof updateDirectoryProfile>[1] = {
        firmName: form.firmName.trim(),
        ownerName: form.ownerName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        intro: form.intro.trim(),
        description: form.description.trim(),
        experience: form.experience.trim() || undefined,
        teamSize: form.teamSize ? Number(form.teamSize) : undefined,
        servicesOffered: form.servicesOffered,
        logoUrl: form.logoUrl.trim() || null,
        coverImageUrl: form.coverImageUrl.trim() || null,
        listingActive: form.listingActive,
        businessHours: {
          weekdays: form.hoursWeekdays,
          saturday: form.hoursSaturday,
          sunday: form.hoursSunday,
        },
        socialLinks,
      };

      if (form.serviceTypeId) {
        payload.serviceTypeId = form.serviceTypeId;
        if (selectedTypeName) {
          payload.category = selectedTypeName as DirectoryProfile["category"];
        }
      }

      await updateDirectoryProfile(profile.id, payload);
      setSaved(true);
      setNotice("Profile saved. Your public page reflects these changes.");
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save profile");
    } finally {
      setBusy(false);
    }
  };

  const addCustomService = () => {
    const value = form.customService.trim();
    if (!value) return;
    if (form.servicesOffered.includes(value)) {
      set("customService", "");
      return;
    }
    set("servicesOffered", [...form.servicesOffered, value]);
    set("customService", "");
  };

  const addPortfolio = async () => {
    if (!profile || !portfolioUrl.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const img = await servicePlatformService.addPortfolioImage(profile.id, {
        imageUrl: portfolioUrl.trim(),
        caption: portfolioCaption,
        sortOrder: (portfolio[portfolio.length - 1]?.sortOrder ?? 0) + 10,
      });
      setPortfolio((prev) => [...prev, img]);
      setPortfolioUrl("");
      setPortfolioCaption("");
      setNotice("Portfolio image added.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add image");
    } finally {
      setBusy(false);
    }
  };

  const removePortfolio = async (imageId: string) => {
    if (!profile || busy) return;
    setBusy(true);
    setError(null);
    try {
      await servicePlatformService.deletePortfolioImage(profile.id, imageId);
      setPortfolio((prev) => prev.filter((p) => p.id !== imageId));
      setNotice("Portfolio image removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove image");
    } finally {
      setBusy(false);
    }
  };

  const submitVerification = async () => {
    if (!profile || busy) return;
    setBusy(true);
    setError(null);
    try {
      const v = await servicePlatformService.submitVerification({
        businessRegistrationId: regId || null,
        ownerNotes,
      });
      setVerification(v);
      setNotice("Verification submitted for admin review.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit verification");
    } finally {
      setBusy(false);
    }
  };

  if (!profile) return null;

  const initials = (form.firmName || form.ownerName || "SP")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <DashboardPage className="space-y-6 py-6 pb-12 md:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-terracotta">
            Storefront
          </p>
          <h1 className="mt-1 font-serif text-3xl font-black text-indigo">Business profile</h1>
          <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-sm font-semibold text-charcoal/60">
            <span className="font-bold text-charcoal">{form.firmName || profile.firmName}</span>
            <span className="text-charcoal/30">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {selectedTypeName || profile.category} · {form.city || profile.city}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={serviceProfilePath(profile)} target="_blank">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" /> View public
            </Button>
          </Link>
          <Button size="sm" disabled={busy} onClick={() => void handleSave()}>
            <Save className="h-3.5 w-3.5" /> {busy ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </div>

      {notice ? (
        <Alert
          variant="success"
          title="Updated"
          description={notice}
          onDismiss={() => setNotice(null)}
        />
      ) : null}
      {error ? (
        <Alert
          variant="danger"
          title="Error"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}
      {saved ? (
        <Alert variant="success" title="Profile saved" description="Public storefront updated." />
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto]">
        <div className="rounded-[1.35rem] border border-indigo/10 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
                Profile completeness
              </p>
              <p className="mt-1 font-serif text-2xl font-black text-indigo">
                {completeness.pct}%
              </p>
              <p className="mt-0.5 text-xs font-semibold text-charcoal/50">
                {completeness.done} of {completeness.total} checklist items
              </p>
            </div>
            <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-sand sm:w-56">
              <div
                className="h-full rounded-full bg-terracotta transition-all"
                style={{ width: `${completeness.pct}%` }}
              />
            </div>
          </div>
        </div>
        <Link
          href={ROUTES.servicesManageBookings}
          className="flex items-center gap-3 rounded-[1.35rem] border border-terracotta/20 bg-terracotta/5 px-4 py-4 shadow-sm transition-colors hover:bg-terracotta/10"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-terracotta text-white">
            <Calendar className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-black text-indigo">Customer bookings</span>
            <span className="mt-0.5 block text-xs font-semibold text-charcoal/55">
              View & respond to service requests
            </span>
          </span>
        </Link>
      </div>

      <div
        className="grid grid-cols-2 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm sm:grid-cols-4 lg:grid-cols-8"
        role="tablist"
        aria-label="Profile sections"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-[1.1rem] px-2.5 py-2.5 text-left transition-colors",
                active
                  ? "bg-terracotta text-white shadow-md shadow-terracotta/20"
                  : "text-charcoal/60 hover:bg-cream/80 hover:text-charcoal"
              )}
            >
              <Icon className={cn("mb-1 h-3.5 w-3.5", active ? "text-white" : "text-terracotta")} />
              <span className="block text-[10px] font-black uppercase tracking-wider">
                {tab.label}
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-[9px] font-semibold leading-snug",
                  active ? "text-white/70" : "text-charcoal/40"
                )}
              >
                {tab.description}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === "Preview" ? (
        <Panel rounded="3xl" padding="none" className="overflow-hidden">
          <div className="relative h-48 bg-sand/40 sm:h-56">
            {form.coverImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.coverImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs font-semibold text-charcoal/35">
                Add a cover image in Branding
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal/70 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md">
                {form.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.logoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="font-serif text-lg font-black text-indigo">{initials}</span>
                )}
              </div>
              <div className="min-w-0 pb-1 text-white">
                <h2 className="truncate font-serif text-2xl font-black">
                  {form.firmName || "Your firm name"}
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-white/80">
                  {selectedTypeName || "Service type"} · {form.city || "City"}
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-3 p-5">
            <p className="text-sm font-semibold leading-relaxed text-charcoal/70">
              {form.intro || form.description || "Add an introduction customers will see first."}
            </p>
            <div className="flex flex-wrap gap-2">
              {form.servicesOffered.slice(0, 6).map((s) => (
                <Badge key={s} tone="neutral" size="sm">
                  {s}
                </Badge>
              ))}
              {form.servicesOffered.length === 0 ? (
                <span className="text-xs font-semibold text-charcoal/40">
                  No services listed yet
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Badge tone={form.listingActive ? "success" : "warning"} size="sm">
                {form.listingActive ? "Listed in directory" : "Hidden from directory"}
              </Badge>
              <Badge
                tone={
                  verification?.status === "approved"
                    ? "success"
                    : verification?.status === "pending"
                      ? "warning"
                      : "neutral"
                }
                size="sm"
              >
                {verification?.status ?? profile.verificationStatus ?? "unverified"}
              </Badge>
            </div>
          </div>
        </Panel>
      ) : null}

      {activeTab === "Personal" ? (
        <Panel title="Owner & contact" description="How customers reach you." rounded="3xl" padding="lg">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Owner name" required>
              <TextInput
                value={form.ownerName}
                onChange={(e) => set("ownerName", e.target.value)}
              />
            </FormField>
            <FormField label="Business email" required>
              <TextInput
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </FormField>
            <FormField label="Mobile" required>
              <TextInput value={form.mobile} onChange={(e) => set("mobile", e.target.value)} />
            </FormField>
            <FormField label="WhatsApp number" hint="Shown as a chat link when filled.">
              <TextInput
                value={form.whatsapp}
                onChange={(e) => set("whatsapp", e.target.value)}
                placeholder="91XXXXXXXXXX"
              />
            </FormField>
          </div>
        </Panel>
      ) : null}

      {activeTab === "Business" ? (
        <Panel
          title="Business details"
          description="Firm identity shown on your public Services profile."
          rounded="3xl"
          padding="lg"
        >
          <div className="space-y-4">
            <FormField label="Firm name" required>
              <TextInput
                value={form.firmName}
                onChange={(e) => set("firmName", e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Service type" required>
                <CustomSelect
                  options={serviceTypeOptions}
                  value={form.serviceTypeId || serviceTypeOptions[0]?.value || ""}
                  onChange={(v) => set("serviceTypeId", v)}
                  accent="terracotta"
                  searchable
                  placeholder={locationsReady ? "Select trade" : "Loading…"}
                  buttonClassName="bg-cream border border-sand text-sm font-semibold px-3 py-2.5 rounded-xl"
                />
              </FormField>
              <FormField label="City" required>
                <CustomSelect
                  options={cityOptionsWithoutAll}
                  value={form.city}
                  onChange={(v) => set("city", v)}
                  accent="terracotta"
                  searchable
                  placeholder={locationsReady ? "Select city" : "Loading cities…"}
                  buttonClassName="bg-cream border border-sand text-sm font-semibold px-3 py-2.5 rounded-xl"
                />
              </FormField>
            </div>
            <FormField label="Address">
              <TextInput
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                placeholder="Street, landmark, area"
              />
            </FormField>
            <FormField label="Short introduction" hint="One-line pitch at the top of your public page.">
              <TextInput
                value={form.intro}
                onChange={(e) => set("intro", e.target.value)}
                placeholder="Trusted electricians for homes & offices in Udaipur"
              />
            </FormField>
            <FormField label="About your business">
              <TextArea
                rows={5}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Experience">
                <TextInput
                  value={form.experience}
                  onChange={(e) => set("experience", e.target.value)}
                  placeholder="e.g. 12 years"
                />
              </FormField>
              <FormField label="Team size">
                <TextInput
                  type="number"
                  min={1}
                  value={form.teamSize}
                  onChange={(e) => set("teamSize", e.target.value)}
                  placeholder="e.g. 8"
                />
              </FormField>
            </div>
            <div className="flex items-start justify-between gap-4 rounded-2xl border border-indigo/10 bg-sand/25 px-4 py-3.5">
              <div>
                <p className="text-sm font-bold text-charcoal">Show in Services directory</p>
                <p className="mt-0.5 text-xs font-semibold text-charcoal/50">
                  Turn off to hide your firm from public search while keeping the profile URL.
                </p>
              </div>
              <Switch
                checked={form.listingActive}
                onCheckedChange={(v) => set("listingActive", v)}
                accent="terracotta"
                aria-label="Directory listing active"
              />
            </div>
          </div>
        </Panel>
      ) : null}

      {activeTab === "Branding" ? (
        <Panel
          title="Logo & cover"
          description="Image URLs for now — use a hosted image link (CDN, Drive public link, etc.)."
          rounded="3xl"
          padding="lg"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Logo image URL">
              <TextInput
                value={form.logoUrl}
                onChange={(e) => set("logoUrl", e.target.value)}
                placeholder="https://…"
              />
            </FormField>
            <FormField label="Cover / banner image URL">
              <TextInput
                value={form.coverImageUrl}
                onChange={(e) => set("coverImageUrl", e.target.value)}
                placeholder="https://…"
              />
            </FormField>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="flex h-28 items-center justify-center overflow-hidden rounded-2xl border border-indigo/10 bg-sand/30">
              {form.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logoUrl} alt="Logo preview" className="h-full w-full object-contain p-3" />
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal/35">
                  Logo preview
                </span>
              )}
            </div>
            <div className="flex h-28 items-center justify-center overflow-hidden rounded-2xl border border-indigo/10 bg-sand/30">
              {form.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.coverImageUrl}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal/35">
                  Cover preview
                </span>
              )}
            </div>
          </div>
        </Panel>
      ) : null}

      {activeTab === "Services" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Panel
            title="Services offered"
            description="Chip list shown on your public profile."
            rounded="3xl"
            padding="lg"
          >
            <div className="flex flex-wrap gap-2">
              {form.servicesOffered.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    set(
                      "servicesOffered",
                      form.servicesOffered.filter((x) => x !== s)
                    )
                  }
                  className="rounded-full border border-terracotta/20 bg-terracotta/5 px-3 py-1.5 text-[11px] font-bold text-terracotta transition-colors hover:bg-terracotta hover:text-white"
                >
                  {s} ×
                </button>
              ))}
              {form.servicesOffered.length === 0 ? (
                <p className="text-xs font-semibold text-charcoal/40">No services yet.</p>
              ) : null}
            </div>
            <div className="mt-4 flex gap-2">
              <TextInput
                value={form.customService}
                onChange={(e) => set("customService", e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomService();
                  }
                }}
                placeholder="Add a service (e.g. AC repair)"
                className="flex-1"
              />
              <Button type="button" variant="secondary" onClick={addCustomService}>
                Add
              </Button>
            </div>
          </Panel>

          <Panel
            title="Business hours"
            description="Shown in the public profile sidebar."
            rounded="3xl"
            padding="lg"
          >
            <div className="space-y-3">
              <FormField label="Weekdays">
                <TextInput
                  value={form.hoursWeekdays}
                  onChange={(e) => set("hoursWeekdays", e.target.value)}
                />
              </FormField>
              <FormField label="Saturday">
                <TextInput
                  value={form.hoursSaturday}
                  onChange={(e) => set("hoursSaturday", e.target.value)}
                />
              </FormField>
              <FormField label="Sunday">
                <TextInput
                  value={form.hoursSunday}
                  onChange={(e) => set("hoursSunday", e.target.value)}
                />
              </FormField>
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === "Portfolio" ? (
        <Panel
          title="Work portfolio"
          description="Showcase completed jobs. Paste image URLs (max 24)."
          rounded="3xl"
          padding="lg"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <FormField label="Image URL">
              <TextInput
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://…"
              />
            </FormField>
            <FormField label="Caption">
              <TextInput
                value={portfolioCaption}
                onChange={(e) => setPortfolioCaption(e.target.value)}
              />
            </FormField>
            <div className="flex items-end">
              <Button
                type="button"
                disabled={busy || !portfolioUrl.trim()}
                onClick={() => void addPortfolio()}
                className="w-full"
              >
                Add image
              </Button>
            </div>
          </div>

          {portfolio.length === 0 ? (
            <p className="mt-6 text-center text-xs font-semibold text-charcoal/40">
              No portfolio images yet.
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {portfolio.map((img) => (
                <div
                  key={img.id}
                  className="group relative overflow-hidden rounded-2xl border border-indigo/10 bg-sand/20"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.imageUrl}
                    alt={img.caption || ""}
                    className="aspect-square w-full object-cover"
                  />
                  {img.caption ? (
                    <p className="truncate px-2 py-1.5 text-[10px] font-semibold text-charcoal/55">
                      {img.caption}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void removePortfolio(img.id)}
                    className="absolute right-2 top-2 rounded-lg bg-white/95 p-1.5 text-rose-600 opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Panel>
      ) : null}

      {activeTab === "Social" ? (
        <Panel
          title="Social links"
          description="Optional profiles shown on your public page."
          rounded="3xl"
          padding="lg"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(
              [
                ["facebook", "Facebook URL"],
                ["instagram", "Instagram URL"],
                ["linkedin", "LinkedIn URL"],
                ["twitter", "X / Twitter URL"],
                ["youtube", "YouTube URL"],
              ] as const
            ).map(([key, label]) => (
              <FormField key={key} label={label}>
                <TextInput
                  value={form[key]}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder="https://…"
                />
              </FormField>
            ))}
          </div>
          <p className="mt-4 text-[11px] font-semibold text-charcoal/45">
            Premium “Visit Website” button is managed under{" "}
            <Link href={ROUTES.servicesManage} className="font-bold text-terracotta hover:underline">
              Manage hub → Website promotion
            </Link>
            .
          </p>
        </Panel>
      ) : null}

      {activeTab === "Verify" ? (
        <Panel
          title="Business verification"
          description="Submit registration details for a verified badge on your public profile."
          rounded="3xl"
          padding="lg"
        >
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge
              tone={
                verification?.status === "approved"
                  ? "success"
                  : verification?.status === "pending"
                    ? "warning"
                    : verification?.status === "rejected"
                      ? "danger"
                      : "neutral"
              }
            >
              {verification?.status ?? "not submitted"}
            </Badge>
            {verification?.status === "approved" ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified badge live
              </span>
            ) : null}
            {verification?.status === "pending" ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                <Clock className="h-3.5 w-3.5" /> Awaiting admin review
              </span>
            ) : null}
          </div>
          {verification?.status === "rejected" && verification.rejectionReason ? (
            <Alert
              variant="danger"
              title="Rejected"
              description={verification.rejectionReason}
              className="mb-4"
            />
          ) : null}
          <div className="space-y-4">
            <FormField label="Business registration / GST ID">
              <TextInput
                value={regId}
                onChange={(e) => setRegId(e.target.value)}
                placeholder="Optional ID"
                disabled={verification?.status === "pending" || verification?.status === "approved"}
              />
            </FormField>
            <FormField label="Notes for reviewers">
              <TextArea
                rows={3}
                value={ownerNotes}
                onChange={(e) => setOwnerNotes(e.target.value)}
                disabled={verification?.status === "pending" || verification?.status === "approved"}
              />
            </FormField>
            {verification?.status !== "approved" && verification?.status !== "pending" ? (
              <Button type="button" disabled={busy} onClick={() => void submitVerification()}>
                Submit for verification
              </Button>
            ) : null}
          </div>
        </Panel>
      ) : null}

      {activeTab !== "Preview" && activeTab !== "Portfolio" && activeTab !== "Verify" ? (
        <div className="flex justify-end">
          <Button type="button" disabled={busy} onClick={() => void handleSave()} className="min-w-40">
            <Save className="h-4 w-4" /> {busy ? "Saving…" : "Save profile"}
          </Button>
        </div>
      ) : null}
    </DashboardPage>
  );
}
