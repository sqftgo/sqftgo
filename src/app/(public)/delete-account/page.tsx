"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, AlertTriangle, CheckCircle2 } from "@/lib/icons/lucide";
import { useApp } from "@/context/AppContext";
import { authService } from "@/services/auth";
import { Alert, Button, EmptyState, Panel } from "@/components/ui";
import { handleClientError } from "@/lib/errors/handle-client-error";

export default function DeleteAccountPage() {
  const router = useRouter();
  const { isLoggedIn, sessionReady, userEmail, logout } = useApp();
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmation !== "DELETE") return;
    setBusy(true);
    try {
      await authService.deleteAccount();
      await logout().catch(() => undefined);
      setDone(true);
      setTimeout(() => router.replace("/"), 2400);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to delete account" });
    } finally {
      setBusy(false);
    }
  };

  if (!sessionReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <p className="text-sm font-semibold text-charcoal/50">Loading…</p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
          <h2 className="text-2xl font-serif font-black text-charcoal mb-2">Account deleted</h2>
          <p className="text-sm font-semibold text-charcoal/60">
            Your SqftGo account and profile data have been removed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link
        href={isLoggedIn ? "/settings" : "/"}
        className="inline-flex items-center gap-2 text-xs font-bold text-charcoal/50 hover:text-indigo mb-8 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {isLoggedIn ? "Back to settings" : "Back to home"}
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-serif font-black text-charcoal flex items-center gap-3">
          <Trash2 className="w-8 h-8 text-terracotta" />
          Delete your account
        </h1>
        <p className="text-charcoal/50 text-sm font-semibold mt-2 leading-relaxed">
          Permanently remove your SqftGo account. This action cannot be undone.
        </p>
      </div>

      <div className="space-y-6">
        <Panel title="What is deleted" padding="lg" rounded="3xl">
          <ul className="text-sm font-semibold text-charcoal/70 space-y-2 list-disc pl-5">
            <li>Your profile (name, email, phone, avatar, and bio)</li>
            <li>Favourites, saved filters, and notification preferences tied to your account</li>
            <li>Messages and enquiries linked to your user ID</li>
          </ul>
          <p className="text-xs font-semibold text-charcoal/45 mt-4">
            Some records may be retained where required by law (for example payment or audit logs).
            See our{" "}
            <Link href="/privacy" className="text-indigo hover:underline">
              Privacy Policy
            </Link>{" "}
            for details.
          </p>
        </Panel>

        {!isLoggedIn ? (
          <EmptyState
            title="Sign in to continue"
            description="You must be signed in to confirm account deletion. Use the same email or phone as the SqftGo app."
            icon={<AlertTriangle className="w-8 h-8 text-terracotta/60" />}
          >
            <Link href="/login?next=/delete-account">
              <Button variant="secondary" fullWidth>
                Sign in
              </Button>
            </Link>
          </EmptyState>
        ) : (
          <>
            <Alert
              variant="warning"
              title="This is permanent"
              description={`Deleting removes access for ${userEmail ?? "your account"} immediately.`}
            />
            <form onSubmit={(e) => void handleDelete(e)} className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="delete-confirm"
                  className="text-[10px] font-black text-charcoal/50 uppercase tracking-wider"
                >
                  Type DELETE to confirm
                </label>
                <input
                  id="delete-confirm"
                  type="text"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  autoComplete="off"
                  placeholder="DELETE"
                  className="bg-sand/30 border border-indigo/10 text-sm font-semibold px-4 py-3 rounded-xl text-charcoal"
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                fullWidth
                loading={busy}
                disabled={confirmation !== "DELETE"}
                className="border-terracotta/30 text-terracotta hover:bg-terracotta/10"
              >
                Delete my account permanently
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}