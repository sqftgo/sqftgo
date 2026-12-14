"use client";

/**
 * Edit profile — dedicated edit mode (Eleken view→edit pattern).
 * Matches /profile: two-column identity preview + grouped form fields.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { useApp } from "@/context/AppContext";
import { useActiveCities } from "@/hooks/useActiveCities";
import { ROUTES } from "@/constants/routes";
import { ArrowLeft, Camera, Save, Trash2 } from "@/lib/icons/lucide";
import {
  Alert,
  Avatar,
  Button,
  FormField,
  TextInput,
  TextArea,
  Panel,
  CustomSelect,
} from "@/components/ui";
import { ClientPortalHeader } from "@/components/shared/ClientPortalHeader";
import { uploadAvatar } from "@/lib/uploads/avatar";

export default function EditProfilePage() {
  const { isLoggedIn, userEmail, userName, userProfile, updateProfile, sessionReady } =
    useApp();
  const { cities, cityOptionsWithoutAll, locationsReady } = useActiveCities();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const defaultCity = cities[0] ?? "Udaipur";
  const [form, setForm] = useState({
    name: userName || "",
    phone: userProfile?.phone || "",
    city: userProfile?.city || defaultCity,
    bio: userProfile?.bio || "",
    avatarUrl: userProfile?.avatar || "",
  });

  useEffect(() => {
    if (!sessionReady) return;
    if (!isLoggedIn) {
      router.replace(`/login?next=${encodeURIComponent(ROUTES.profileEdit)}`);
      return;
    }
    setForm({
      name: userName || userProfile?.name || "",
      phone: userProfile?.phone || "",
      city: userProfile?.city || defaultCity,
      bio: userProfile?.bio || "",
      avatarUrl: userProfile?.avatar || "",
    });
  }, [sessionReady, isLoggedIn, userName, userProfile, router, defaultCity]);

  useEffect(() => {
    if (!locationsReady || cities.length === 0) return;
    const ok = cities.some((c) => c.toLowerCase() === form.city.toLowerCase());
    if (!ok) {
      setForm((f) => ({ ...f, city: cities[0] ?? f.city }));
    }
  }, [locationsReady, cities, form.city]);

  const completionBits = useMemo(
    () => [
      Boolean(form.name.trim()),
      Boolean(form.phone.trim()),
      Boolean(form.city.trim()),
      Boolean(form.bio.trim()),
      Boolean(form.avatarUrl),
    ],
    [form]
  );
  const completionFilled = completionBits.filter(Boolean).length;
  const completion = Math.round((completionFilled / completionBits.length) * 100);

  const handleAvatarPick = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || uploading) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadAvatar(file);
      setForm((f) => ({ ...f, avatarUrl: url }));
    } catch (err) {
      handleClientError(err, { fallback: "Avatar upload failed" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const clearAvatar = () => {
    setForm((f) => ({ ...f, avatarUrl: "" }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || uploading) return;
    setBusy(true);
    setError(null);
    try {
      await updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        city: form.city.trim() || null,
        bio: form.bio.trim() || null,
        avatarUrl: form.avatarUrl || null,
      });
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        router.push(ROUTES.profile);
      }, 1000);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update profile" });
    } finally {
      setBusy(false);
    }
  };

  if (!sessionReady || !isLoggedIn) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-4">
        <p className="text-sm font-semibold text-charcoal/50">Loading profile…</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-10">
      <ClientPortalHeader
        title="Edit profile"
        description="Update the details shown on your profile. Email stays tied to your login."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(ROUTES.profile)}
            aria-label="Back to profile"
            className="px-2.5"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
        }
      />

      {saved ? <Alert variant="success" title="Profile updated!" className="mb-5" /> : null}
      {error ? (
        <Alert
          variant="danger"
          title={error}
          className="mb-5"
          onDismiss={() => setError(null)}
        />
      ) : null}

      <form onSubmit={(e) => void handleSave(e)}>
        <div className="lg:grid lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:gap-8 lg:items-start space-y-6 lg:space-y-0">
          {/* Preview sidebar — mirrors profile identity card */}
          <aside className="lg:sticky lg:top-24 space-y-4">
            <Panel padding="lg" rounded="3xl" className="shadow-lg bg-white/90">
              <div className="flex flex-col items-center text-center gap-4">
                <Avatar
                  name={form.name.trim() || userEmail}
                  src={form.avatarUrl || null}
                  size="xl"
                  shape="rounded"
                  tone="indigo"
                  className="ring-4 ring-sand/60"
                />
                <div className="min-w-0 w-full">
                  <p className="text-lg font-serif font-black text-charcoal capitalize truncate">
                    {form.name.trim() || "Your name"}
                  </p>
                  <p className="text-sm text-charcoal/50 font-semibold truncate mt-0.5">
                    {userEmail}
                  </p>
                  {(form.city || form.phone) && (
                    <p className="text-xs text-charcoal/45 font-semibold mt-2">
                      {[form.city, form.phone].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-indigo/8">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-charcoal/40">
                    Profile completion
                  </span>
                  <span className="text-xs font-bold text-indigo">{completion}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-sand overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo transition-[width] duration-300"
                    style={{ width: `${completion}%` }}
                  />
                </div>
                <p className="text-[11px] text-charcoal/45 font-medium mt-1.5">
                  {completionFilled} of {completionBits.length} fields filled
                </p>
              </div>

              <div className="mt-5 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => void handleAvatarPick(e.target.files)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  fullWidth
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="w-3.5 h-3.5" />
                  {uploading ? "Uploading…" : form.avatarUrl ? "Change photo" : "Upload photo"}
                </Button>
                {form.avatarUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    fullWidth
                    disabled={uploading}
                    onClick={clearAvatar}
                    className="text-charcoal/50 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove photo
                  </Button>
                ) : null}
              </div>
            </Panel>

            <p className="text-center text-[11px] text-charcoal/40 font-medium px-2">
              JPEG, PNG, WebP, or GIF · max size set by upload limits
            </p>
          </aside>

          {/* Form fields */}
          <div className="space-y-5">
            <Panel padding="lg" rounded="3xl" className="shadow-lg bg-white/80 space-y-5">
              <div>
                <h2 className="text-sm font-black text-charcoal tracking-tight">
                  Personal details
                </h2>
                <p className="text-xs text-charcoal/45 font-medium mt-0.5">
                  Shown on your profile and used when dealers contact you.
                </p>
              </div>

              <FormField label="Display name" required hint="At least 2 characters">
                <TextInput
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Your name"
                  required
                  minLength={2}
                  autoComplete="name"
                />
              </FormField>

              <FormField
                label="Phone"
                hint="Include country code, e.g. +91 98765 43210"
              >
                <TextInput
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  autoComplete="tel"
                />
              </FormField>

              <FormField
                label="Email"
                hint="Managed with your login — contact support to change it"
              >
                <TextInput value={userEmail} disabled autoComplete="email" />
              </FormField>

              <FormField label="City">
                <CustomSelect
                  options={cityOptionsWithoutAll}
                  value={form.city}
                  onChange={(v) => setForm((f) => ({ ...f, city: v }))}
                  accent="indigo"
                  buttonClassName="bg-sand/30 border border-indigo/10 text-sm font-semibold px-4 py-3 rounded-xl text-charcoal"
                  placeholder={locationsReady ? "Select city" : "Loading cities…"}
                />
              </FormField>

              <FormField
                label="Bio"
                hint={`${form.bio.length}/500 characters`}
              >
                <TextArea
                  value={form.bio}
                  onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  rows={4}
                  placeholder="Tell dealers a bit about yourself…"
                  maxLength={500}
                />
              </FormField>
            </Panel>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-1 pb-8">
              <Link href={ROUTES.profile} className="sm:w-auto">
                <Button type="button" variant="ghost" size="sm" fullWidth className="sm:w-auto">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                disabled={busy || uploading || form.name.trim().length < 2}
                className="sm:w-auto"
              >
                <Save className="w-4 h-4" /> {busy ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
