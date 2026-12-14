"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  CheckCircle2,
  MessageSquare,
  Plus,
  Send,
} from "@/lib/icons/lucide";
import { messageService } from "@/services";
import type { MessageThread, MessageThreadDetail } from "@/types";
import {
  DashboardPageHeader,
  Avatar,
  Badge,
  Button,
  TextInput,
  TextArea,
  FormField,
  Dialog,
  PageLoader,
  EmptyState,
  Alert,
  SearchInput,
  GlobalLoading,
} from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/cn";

type StatusFilter = "all" | "open" | "resolved";

const LANES: Array<{ id: StatusFilter; label: string; description: string }> = [
  { id: "all", label: "All", description: "Every thread" },
  { id: "open", label: "Open", description: "Needs reply" },
  { id: "resolved", label: "Resolved", description: "Closed tickets" },
];

function parseLane(value: string | null): StatusFilter {
  if (value === "open" || value === "resolved") return value;
  return "all";
}

export default function AdminMessagesPage() {
  return (
    <React.Suspense fallback={<PageLoader label="Loading messages…" />}>
      <MessagesContent />
    </React.Suspense>
  );
}

function MessagesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const statusFilter = parseLane(searchParams.get("lane"));

  const { sessionReady, isLoggedIn } = useApp();
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MessageThreadDetail | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [compose, setCompose] = useState({
    participantEmail: "",
    subject: "",
    body: "",
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const setLane = (next: StatusFilter) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("lane");
    else params.set("lane", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const refresh = useCallback(async () => {
    const rows = await messageService.listThreads({ kind: "support" });
    const all = await messageService.listThreads();
    const byId = new Map<string, MessageThread>();
    for (const t of [...rows, ...all]) byId.set(t.id, t);
    const sorted = [...byId.values()].sort((a, b) =>
      b.lastMessageAt.localeCompare(a.lastMessageAt)
    );
    setThreads(sorted);
    return sorted;
  }, []);

  useEffect(() => {
    if (!sessionReady || !isLoggedIn) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const sorted = await refresh();
        if (!cancelled && sorted.length > 0) {
          setSelectedId((prev) => prev ?? sorted[0].id);
        }
      } catch (err) {
        if (!cancelled) {
          handleClientError(err, { fallback: "Unable to load support messages" });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionReady, isLoggedIn, refresh]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setDetailLoading(true);
        const d = await messageService.getThread(selectedId);
        if (!cancelled) setDetail(d);
      } catch (err) {
        if (!cancelled) {
          handleClientError(err, { fallback: "Unable to load conversation" });
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [detail?.messages.length]);

  const counts = useMemo(
    () => ({
      all: threads.length,
      open: threads.filter((t) => t.status === "open").length,
      resolved: threads.filter(
        (t) => t.status === "resolved" || t.status === "archived"
      ).length,
    }),
    [threads]
  );

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      const isResolved = t.status === "resolved" || t.status === "archived";
      if (statusFilter === "open" && isResolved) return false;
      if (statusFilter === "resolved" && !isResolved) return false;
      if (!q) return true;
      const other = t.participants.find((p) => p.role !== "admin") ?? t.participants[0];
      return (
        t.subject.toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q) ||
        (other?.name ?? "").toLowerCase().includes(q) ||
        (other?.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [threads, search, statusFilter]);

  const selectedThread = threads.find((t) => t.id === selectedId) ?? null;

  const handleReply = async (resolve: boolean) => {
    if (!selectedId || !reply.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await messageService.reply(selectedId, reply.trim());
      if (resolve) {
        await messageService.updateThread(selectedId, { status: "resolved" });
      }
      setReply("");
      await refresh();
      const d = await messageService.getThread(selectedId);
      setDetail(d);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to reply" });
    } finally {
      setBusy(false);
    }
  };

  const handleResolveOnly = async () => {
    if (!selectedId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await messageService.updateThread(selectedId, { status: "resolved" });
      await refresh();
      const d = await messageService.getThread(selectedId);
      setDetail(d);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to resolve thread" });
    } finally {
      setBusy(false);
    }
  };

  const handleCompose = async () => {
    if (!compose.participantEmail.trim() || !compose.subject.trim() || !compose.body.trim()) {
      setError("Email, subject, and message are required");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await messageService.createThread({
        participantEmail: compose.participantEmail,
        subject: compose.subject,
        body: compose.body,
        kind: "support",
      });
      setComposeOpen(false);
      setCompose({ participantEmail: "", subject: "", body: "" });
      await refresh();
      setSelectedId(created.id);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to create ticket" });
    } finally {
      setBusy(false);
    }
  };

  const otherParticipant =
    selectedThread?.participants.find((p) => p.role !== "admin") ??
    selectedThread?.participants[0];
  const isResolved =
    selectedThread?.status === "resolved" || selectedThread?.status === "archived";

  return (
    <DashboardPage className="flex min-h-0 flex-col space-y-6 pb-8">
      <DashboardPageHeader
        eyebrow="Workspace"
        title="Messages"
        description="Support conversations with buyers, dealers, and service providers."
        actions={
          <Button variant="primary" size="sm" onClick={() => setComposeOpen(true)}>
            <Plus className="h-4 w-4" /> New Ticket
          </Button>
        }
      />

      <div
        className="grid grid-cols-3 gap-1 rounded-[1.35rem] border border-indigo/10 bg-white p-1.5 shadow-sm"
        role="tablist"
        aria-label="Message status"
      >
        {LANES.map((item) => {
          const active = statusFilter === item.id;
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
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider">
                  {item.label}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums",
                    active ? "bg-white/15 text-white" : "bg-terracotta/10 text-terracotta"
                  )}
                >
                  {counts[item.id]}
                </span>
              </div>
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
        <Alert variant="danger" title={error} onDismiss={() => setError(null)} />
      ) : null}

      <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-semibold text-charcoal/50">
          {counts.open} open · {filteredThreads.length} in this lane
        </p>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search conversations…"
          accent="terracotta"
          containerClassName="w-full sm:w-64 flex-none min-w-0"
        />
      </div>

      {!sessionReady || loading ? (
        <GlobalLoading label="Loading support messages…" />
      ) : (
        <div className="flex min-h-[520px] h-[min(640px,calc(100vh-22rem))] flex-col overflow-hidden rounded-[1.5rem] border border-indigo/10 bg-white shadow-[0_14px_32px_-26px_rgba(28,36,64,0.55)] lg:flex-row">
          <aside className="flex max-h-[40vh] w-full shrink-0 flex-col border-b border-indigo/10 lg:max-h-none lg:w-80 lg:border-b-0 lg:border-r xl:w-96">
            <div className="flex-1 overflow-y-auto">
              {filteredThreads.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={<MessageSquare className="h-8 w-8 text-terracotta/40" />}
                    title="No conversations"
                    description="No support threads match this lane."
                  />
                </div>
              ) : (
                filteredThreads.map((msg) => {
                  const other =
                    msg.participants.find((p) => p.role !== "admin") ?? msg.participants[0];
                  const resolved =
                    msg.status === "resolved" || msg.status === "archived";
                  const active = msg.id === selectedId;
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => setSelectedId(msg.id)}
                      className={cn(
                        "w-full cursor-pointer border-b border-indigo/5 px-4 py-3.5 text-left transition-colors",
                        active
                          ? "border-l-2 border-l-terracotta bg-terracotta/8"
                          : "border-l-2 border-l-transparent hover:bg-sand/40"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar
                          name={other?.name ?? msg.subject}
                          size="sm"
                          tone="indigo"
                          className="mt-0.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-bold text-charcoal">
                              {other?.name ?? "Participant"}
                            </p>
                            <span className="shrink-0 text-[9px] font-semibold text-charcoal/35">
                              {new Date(msg.lastMessageAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[10px] font-black uppercase tracking-wide text-charcoal/45">
                            {msg.subject}
                          </p>
                          <p className="mt-1 truncate text-[11px] font-semibold text-charcoal/50">
                            {msg.lastMessage}
                          </p>
                          <div className="mt-2">
                            <Badge tone={resolved ? "success" : "warning"} size="sm">
                              {resolved ? "Resolved" : "Open"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-cream/30">
            {!selectedThread ? (
              <div className="flex flex-1 items-center justify-center p-8">
                <EmptyState
                  icon={<MessageSquare className="h-8 w-8 text-terracotta/40" />}
                  title="Select a conversation"
                  description="Choose a support thread from the list to view and reply."
                />
              </div>
            ) : (
              <>
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-indigo/10 bg-white px-4 py-4 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      name={otherParticipant?.name ?? selectedThread.subject}
                      size="md"
                      tone="indigo"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-charcoal">
                        {otherParticipant?.name ?? "Participant"}
                      </p>
                      <p className="truncate text-[10px] font-semibold text-charcoal/40">
                        {otherParticipant?.email ?? ""} · {selectedThread.subject}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={isResolved ? "success" : "warning"} size="sm">
                      {isResolved ? "Resolved" : "Open"}
                    </Badge>
                    {!isResolved ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleResolveOnly()}
                        className="hidden sm:inline-flex"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                      </Button>
                    ) : (
                      <span className="hidden items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-charcoal/40 sm:inline-flex">
                        <Archive className="h-3 w-3" /> Closed
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                  {detailLoading && !detail ? (
                    <PageLoader label="Loading thread…" />
                  ) : (
                    (detail?.messages ?? []).map((m) => {
                      const sender = detail?.participants.find((p) => p.id === m.senderId);
                      const isAdmin = sender?.role === "admin";
                      return (
                        <div
                          key={m.id}
                          className={cn("flex", isAdmin ? "justify-end" : "justify-start")}
                        >
                          <div
                            className={cn(
                              "max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%]",
                              isAdmin
                                ? "rounded-br-md bg-terracotta text-white"
                                : "rounded-bl-md border border-indigo/10 bg-white text-charcoal"
                            )}
                          >
                            <p
                              className={cn(
                                "mb-1 text-[9px] font-black uppercase tracking-wider",
                                isAdmin ? "text-white/70" : "text-charcoal/40"
                              )}
                            >
                              {m.senderName}
                            </p>
                            <p className="whitespace-pre-wrap text-sm font-semibold leading-relaxed">
                              {m.body}
                            </p>
                            <p
                              className={cn(
                                "mt-2 text-[9px] font-semibold",
                                isAdmin ? "text-white/55" : "text-charcoal/30"
                              )}
                            >
                              {new Date(m.createdAt).toLocaleString("en-IN", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {!isResolved ? (
                  <div className="shrink-0 border-t border-indigo/10 bg-white p-4">
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <TextInput
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void handleReply(false);
                          }
                        }}
                        placeholder="Type your reply…"
                        className="flex-1"
                        aria-label="Reply message"
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busy || !reply.trim()}
                          onClick={() => void handleReply(false)}
                        >
                          <Send className="h-3.5 w-3.5" /> Send
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={busy || !reply.trim()}
                          onClick={() => void handleReply(true)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Send & Resolve
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="shrink-0 border-t border-indigo/10 bg-sand/30 px-5 py-3 text-[11px] font-semibold text-charcoal/45">
                    This conversation is resolved. Open a new ticket to continue.
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      <Dialog
        open={composeOpen}
        onClose={() => {
          if (!busy) setComposeOpen(false);
        }}
        title="New Support Ticket"
        description="Start a conversation with a user or dealer by email."
        className="max-w-md"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => setComposeOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => void handleCompose()}
            >
              Create Ticket
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormField label="Participant email" required>
            <TextInput
              value={compose.participantEmail}
              onChange={(e) =>
                setCompose({ ...compose, participantEmail: e.target.value })
              }
              placeholder="user@example.com"
            />
          </FormField>
          <FormField label="Subject" required>
            <TextInput
              value={compose.subject}
              onChange={(e) => setCompose({ ...compose, subject: e.target.value })}
              placeholder="Subject"
            />
          </FormField>
          <FormField label="Message" required>
            <TextArea
              value={compose.body}
              onChange={(e) => setCompose({ ...compose, body: e.target.value })}
              rows={4}
              placeholder="Message…"
              className="resize-none"
            />
          </FormField>
        </div>
      </Dialog>
    </DashboardPage>
  );
}
