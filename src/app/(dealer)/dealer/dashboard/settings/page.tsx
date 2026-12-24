"use client";

import React, { useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import {
  AlertTriangle,
  Bell,
  Globe,
  KeyRound,
  Lock,
  Save,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  User,
} from "@/lib/icons/lucide";
import {
  Alert,
  Button,
  ConfirmDialog,
  CustomSelect,
  FormField,
  Panel,
  SettingsRow,
  Switch,
  TextInput,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/constants/routes";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { DealerSettingsSkeleton } from "@/features/dealer/components/DealerSettingsSkeleton";

type SettingsSection = "account" | "security" | "notifications" | "privacy" | "danger";

const SECTIONS: Array<{
  id: SettingsSection;
  label: string;
  description: string;
  icon: typeof User;
}> = [
  { id: "account", label: "Account", description: "Email & locale", icon: User },
  { id: "security", label: "Security", description: "Password reset", icon: Lock },
  { id: "notifications", label: "Notifications", description: "Email & SMS", icon: Bell },
  { id: "privacy", label: "Privacy", description: "Directory visibility", icon: Shield },
  { id: "danger", label: "Danger zone", description: "Deactivate account", icon: AlertTriangle },
];

export default function DealerSettingsPage() {
  const { userEmail, sessionReady } = useApp();
  const [section, setSection] = useState<SettingsSection>("account");
  const [saved, setSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState(
    "Device preferences updated. These are not synced to the server yet."
  );
  const [saveTone, setSaveTone] = useState<"success" | "warning" | "danger">("warning");
  const [resetBusy, setResetBusy] = useState(false);
  const [deactivateConfirmOpen, setDeactivateConfirmOpen] = useState(false);

  const [form, setForm] = useState({
    email: userEmail || "",
    emailNotifications: true,
    smsNotifications: false,
    marketingEmails: true,
    showPhone: true,
    showEmail: false,
    language: "en",
    timezone: "Asia/Kolkata",
  });

  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaveTone("warning");
    setSaveMessage(
      "Preferences saved on this device only — server sync is not available yet."
    );
    setSaved(true);
    setTimeout(() => setSaved(false), 4000);
  };

  const handlePasswordReset = async () => {
    if (!userEmail) return;
    setResetBusy(true);
    try {
      const { authService } = await import("@/services/auth");
      await authService.resetPassword(userEmail);
      setSaveTone("success");
      setSaveMessage(
        "If an account exists for your email, a password reset link has been sent."
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 5000);
    } catch (err) {
      setSaveTone("danger");
      handleClientError(err, { fallback: "Unable to send reset email" });
      setSaved(true);
    } finally {
      setResetBusy(false);
    }
  };

  if (!sessionReady) {
    return <DealerSettingsSkeleton />;
  }

  const handleDeactivate = () => {
    setDeactivateConfirmOpen(false);
    setSaveTone("warning");
    setSaveMessage(
      "Account deactivation is not available yet. Contact support if you need to close your dealer account."
    );
    setSaved(true);
  };

  return (
    <DashboardPage className="space-y-6 text-charcoal">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-indigo/10 bg-gradient-to-br from-white via-cream to-sand/35 px-5 py-6 shadow-[0_18px_40px_-28px_rgba(28,36,64,0.4)] sm:px-8 sm:py-7">
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-terracotta">
              Workspace preferences
            </p>
            <h1 className="mt-2 font-serif text-2xl font-black tracking-tight text-indigo text-balance sm:text-3xl">
              Settings
            </h1>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-charcoal/55">
              Account, security, notifications, and directory privacy — organized by section so you
              can change one area at a time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={ROUTES.dealerProfile}
              className="rounded-xl border border-indigo/10 bg-white px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-charcoal/60 hover:bg-cream"
            >
              Dealer profile
            </Link>
            <Button type="button" variant="secondary" size="sm" onClick={() => handleSave()}>
              <Save className="h-4 w-4" />
              Save preferences
            </Button>
          </div>
        </div>
      </section>

      {saved ? (
        <Alert
          variant={saveTone}
          title={saveTone === "success" ? "Done" : saveTone === "danger" ? "Error" : "Note"}
          description={saveMessage}
          onDismiss={() => setSaved(false)}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="lg:col-span-4 xl:col-span-3">
          <nav
            className="sticky top-4 space-y-1 rounded-[1.5rem] border border-indigo/10 bg-white p-2 shadow-sm"
            aria-label="Settings sections"
          >
            {SECTIONS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              const danger = item.id === "danger";
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors active:scale-[0.99]",
                    active && !danger && "bg-indigo text-white shadow-md shadow-indigo/20",
                    active && danger && "bg-rose-600 text-white shadow-md shadow-rose-600/20",
                    !active && !danger && "text-charcoal/65 hover:bg-cream/80",
                    !active && danger && "text-rose-600 hover:bg-rose-50"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-black uppercase tracking-wider">
                      {item.label}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block text-[10px] font-semibold",
                        active ? "text-white/70" : "text-charcoal/40"
                      )}
                    >
                      {item.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        <form onSubmit={handleSave} className="lg:col-span-8 xl:col-span-9">
          {section === "account" ? (
            <Panel padding="lg" rounded="3xl" className="space-y-5">
              <div className="flex items-center gap-2.5 border-b border-indigo/5 pb-3">
                <SettingsIcon className="h-4 w-4 text-indigo" />
                <div>
                  <h2 className="text-sm font-serif font-black text-charcoal">Account</h2>
                  <p className="text-[11px] font-semibold text-charcoal/45">
                    Sign-in email and display locale for this device.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <FormField label="Email address" hint="Managed by your SqftGo login.">
                  <TextInput
                    type="email"
                    value={form.email}
                    disabled
                    className="focus:border-indigo/40 focus:ring-indigo/10"
                  />
                </FormField>
                <FormField label="Language">
                  <CustomSelect
                    options={[
                      { label: "English (US)", value: "en" },
                      { label: "हिन्दी (IN)", value: "hi" },
                    ]}
                    value={form.language}
                    onChange={(v) => set("language", v)}
                    accent="indigo"
                    buttonClassName="bg-sand/30 border border-indigo/10 text-xs font-semibold px-4 py-3 rounded-xl text-charcoal"
                  />
                </FormField>
                <FormField label="Timezone">
                  <CustomSelect
                    options={[
                      { label: "Kolkata (GMT+5:30)", value: "Asia/Kolkata" },
                      { label: "London (GMT+0)", value: "UTC" },
                    ]}
                    value={form.timezone}
                    onChange={(v) => set("timezone", v)}
                    accent="indigo"
                    buttonClassName="bg-sand/30 border border-indigo/10 text-xs font-semibold px-4 py-3 rounded-xl text-charcoal"
                  />
                </FormField>
              </div>

              <div className="flex justify-end border-t border-indigo/5 pt-4">
                <Button type="submit" variant="secondary" size="sm">
                  <Save className="h-4 w-4" />
                  Save account prefs
                </Button>
              </div>
            </Panel>
          ) : null}

          {section === "security" ? (
            <Panel padding="lg" rounded="3xl" className="space-y-4">
              <div className="flex items-center gap-2.5 border-b border-indigo/5 pb-3">
                <Lock className="h-4 w-4 text-indigo" />
                <div>
                  <h2 className="text-sm font-serif font-black text-charcoal">Security</h2>
                  <p className="text-[11px] font-semibold text-charcoal/45">
                    Password changes use a secure email reset link.
                  </p>
                </div>
              </div>
              <p className="text-xs font-semibold leading-relaxed text-charcoal/60">
                In-app password change is not available yet. Request a reset email for{" "}
                <strong>{userEmail}</strong>, then complete the flow on the update-password page.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={resetBusy}
                onClick={() => void handlePasswordReset()}
              >
                <KeyRound className="h-3.5 w-3.5" />
                Send password reset email
              </Button>
            </Panel>
          ) : null}

          {section === "notifications" ? (
            <Panel padding="lg" rounded="3xl">
              <div className="mb-2 flex items-center gap-2.5 border-b border-indigo/5 pb-3">
                <Bell className="h-4 w-4 text-indigo" />
                <div>
                  <h2 className="text-sm font-serif font-black text-charcoal">Notifications</h2>
                  <p className="text-[11px] font-semibold text-charcoal/45">
                    Choose how SqftGo reaches you about leads and listings.
                  </p>
                </div>
              </div>

              <SettingsRow
                label="Email alerts"
                description="Listing approvals, inquiries, and offers to your registered email."
                icon={<Globe className="h-4 w-4" />}
                accent="indigo"
              >
                <Switch
                  accent="indigo"
                  checked={form.emailNotifications}
                  onCheckedChange={(v) => set("emailNotifications", v)}
                  aria-label="Email alerts"
                />
              </SettingsRow>

              <SettingsRow
                label="SMS leads"
                description="Mobile updates when buyers send messages or request tours."
                icon={<Bell className="h-4 w-4" />}
                accent="indigo"
              >
                <Switch
                  accent="indigo"
                  checked={form.smsNotifications}
                  onCheckedChange={(v) => set("smsNotifications", v)}
                  aria-label="SMS leads"
                />
              </SettingsRow>

              <SettingsRow
                label="Marketing tips"
                description="Market insights and promotional updates from SqftGo."
                icon={<Globe className="h-4 w-4" />}
                accent="indigo"
              >
                <Switch
                  accent="indigo"
                  checked={form.marketingEmails}
                  onCheckedChange={(v) => set("marketingEmails", v)}
                  aria-label="Marketing tips"
                />
              </SettingsRow>

              <div className="flex justify-end border-t border-indigo/5 pt-4">
                <Button type="submit" variant="secondary" size="sm">
                  <Save className="h-4 w-4" />
                  Save notifications
                </Button>
              </div>
            </Panel>
          ) : null}

          {section === "privacy" ? (
            <Panel padding="lg" rounded="3xl">
              <div className="mb-2 flex items-center gap-2.5 border-b border-indigo/5 pb-3">
                <Shield className="h-4 w-4 text-indigo" />
                <div>
                  <h2 className="text-sm font-serif font-black text-charcoal">Privacy</h2>
                  <p className="text-[11px] font-semibold text-charcoal/45">
                    Control what appears on your public dealer directory card.
                  </p>
                </div>
              </div>

              <SettingsRow
                label="Display contact number"
                description="Show your phone on property detail contact panels."
                icon={<Shield className="h-4 w-4" />}
                accent="indigo"
              >
                <Switch
                  accent="indigo"
                  checked={form.showPhone}
                  onCheckedChange={(v) => set("showPhone", v)}
                  aria-label="Display contact number"
                />
              </SettingsRow>

              <SettingsRow
                label="Display public email"
                description="Show your brokerage email on directory cards."
                icon={<Shield className="h-4 w-4" />}
                accent="indigo"
              >
                <Switch
                  accent="indigo"
                  checked={form.showEmail}
                  onCheckedChange={(v) => set("showEmail", v)}
                  aria-label="Display public email"
                />
              </SettingsRow>

              <div className="flex justify-end border-t border-indigo/5 pt-4">
                <Button type="submit" variant="secondary" size="sm">
                  <Save className="h-4 w-4" />
                  Save privacy
                </Button>
              </div>
            </Panel>
          ) : null}

          {section === "danger" ? (
            <Panel
              padding="lg"
              rounded="3xl"
              className="space-y-4 border-rose-500/15 bg-rose-500/[0.02]"
            >
              <div className="flex items-center gap-2.5 border-b border-rose-500/10 pb-3">
                <AlertTriangle className="h-4 w-4 text-rose-500" />
                <div>
                  <h2 className="text-sm font-serif font-black text-rose-600">Danger zone</h2>
                  <p className="text-[11px] font-semibold text-rose-500/70">
                    Irreversible or high-impact account actions.
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="max-w-lg">
                  <h3 className="text-xs font-bold text-rose-600">
                    Temporarily deactivate partner account
                  </h3>
                  <p className="mt-0.5 text-[10px] font-semibold leading-relaxed text-rose-500/60">
                    Active listings would be suspended and your directory page hidden. Self-serve
                    deactivation is not wired yet.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeactivateConfirmOpen(true)}
                  className="self-start border-rose-200 bg-rose-50 text-rose-600 shadow-none hover:bg-rose-100/70 sm:self-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Deactivate account
                </Button>
              </div>
            </Panel>
          ) : null}
        </form>
      </div>

      <ConfirmDialog
        open={deactivateConfirmOpen}
        onClose={() => setDeactivateConfirmOpen(false)}
        onConfirm={handleDeactivate}
        title="Account deactivation unavailable"
        description="Self-serve deactivation is not wired yet. Closing this dialog acknowledges that no account change will be made."
        confirmLabel="Got it"
        tone="warning"
      />
    </DashboardPage>
  );
}
