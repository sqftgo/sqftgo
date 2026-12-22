"use client";

import React, { useEffect, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { kycService } from "@/services";
import type { DealerKycRecord } from "@/types";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FormField,
  GlobalLoading,
  TextArea,
} from "@/components/ui";
import { FileCheck, Shield } from "@/lib/icons/lucide";

/** Embeddable KYC review queue (used on Admin Dealers). */
export function AdminKycQueue() {
  const [items, setItems] = useState<DealerKycRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<DealerKycRecord | null>(null);
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await kycService.adminList("pending");
      setItems(res.items);
    } catch (err) {
      handleClientError(err, { fallback: "Failed to load KYC queue" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const confirm = async () => {
    if (!pending || !action) return;
    if (action === "reject" && !reason.trim()) {
      setError("Rejection reason is required");
      return;
    }
    setBusy(true);
    try {
      await kycService.adminReview(pending.id, {
        action,
        adminNotes: notes,
        rejectionReason: action === "reject" ? reason : undefined,
      });
      setPending(null);
      setAction(null);
      setReason("");
      setNotes("");
      await load();
    } catch (err) {
      handleClientError(err, { fallback: "Review failed" });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <GlobalLoading label="Loading KYC queue…" />;
  }

  return (
    <div className="space-y-4 text-charcoal">
      {error ? (
        <Alert
          variant="danger"
          title="Error"
          description={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="No pending KYC"
          description="Dealer document submissions awaiting review will appear here."
          icon={<FileCheck className="h-8 w-8 text-terracotta/40" />}
        />
      ) : (
        <div className="space-y-3">
          {items.map((row) => (
            <article
              key={row.id}
              className="rounded-[1.35rem] border border-indigo/10 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta/10 text-terracotta">
                      <Shield className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-serif text-base font-black text-charcoal">
                        {row.userName || "Dealer"}
                      </p>
                      <p className="text-[11px] font-semibold text-charcoal/45">
                        {row.userEmail}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] font-semibold text-charcoal/45">
                    Submitted{" "}
                    {row.submittedAt ? new Date(row.submittedAt).toLocaleString() : "—"}
                  </p>
                </div>
                <Badge tone="warning" size="sm">
                  {row.status}
                </Badge>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl bg-sand/35 px-3.5 py-3 text-xs font-semibold text-charcoal/65 sm:grid-cols-3">
                <p>PAN: {row.panNumber || "—"}</p>
                <p>Aadhaar last4: {row.aadhaarLast4 || "—"}</p>
                <p>Docs: {row.documents.length}</p>
              </div>

              {row.dealerNotes ? (
                <p className="mt-3 text-xs font-semibold text-charcoal/55">{row.dealerNotes}</p>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setPending(row);
                    setAction("approve");
                  }}
                >
                  Approve
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPending(row);
                    setAction("reject");
                  }}
                >
                  Reject
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pending && action)}
        onClose={() => {
          setPending(null);
          setAction(null);
        }}
        title={action === "approve" ? "Approve KYC?" : "Reject KYC?"}
        description="This updates KYC status, dealer role/badge, and writes an activity log."
        confirmLabel={action === "approve" ? "Approve" : "Reject"}
        onConfirm={() => void confirm()}
        tone={action === "reject" ? "danger" : "warning"}
        loading={busy}
      >
        <div className="space-y-3">
          <FormField label="Admin notes">
            <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </FormField>
          {action === "reject" ? (
            <FormField label="Rejection reason" required>
              <TextArea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
            </FormField>
          ) : null}
        </div>
      </ConfirmDialog>
    </div>
  );
}
