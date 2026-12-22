"use client";

import React, { useRef, useState } from "react";
import {
  GripVertical,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Trash2,
  type LucideIcon,
} from "@/lib/icons/lucide";
import { DashboardPageHeader } from "@/components/ui/DashboardPageHeader";
import { Alert } from "@/components/ui/Alert";
import { Switch } from "@/components/ui/Switch";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/SearchInput";
import { Panel } from "@/components/ui/Panel";
import { EmptyState } from "@/components/ui/EmptyState";
import { AdminCard } from "@/components/ui/AdminCard";
import { cn } from "@/lib/cn";
import { DashboardPage } from "@/components/layout/DashboardPage";

export type TaxonomyLayout = "list" | "grid";

export type TaxonomyRow = {
  id: string;
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  /** Extra controls beside toggle/delete (e.g. city cover upload). */
  trailing?: React.ReactNode;
  active: boolean;
};

export type TaxonomyManagerProps = {
  title: string;
  description: string;
  /** Header eyebrow; defaults to Catalog. */
  eyebrow?: string;
  icon: LucideIcon;
  itemLabel: string;
  items: TaxonomyRow[];
  searchPlaceholder?: string;
  form: React.ReactNode;
  onSubmit: () => void;
  submitDisabled?: boolean;
  busy?: boolean;
  saved?: boolean;
  error?: string | null;
  onDismissSaved?: () => void;
  onDismissError?: () => void;
  onToggle: (id: string, active: boolean) => void;
  onDeleteRequest: (id: string, name: string) => void;
  pendingDelete: { id: string; name: string } | null;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Initial layout; users can switch between grid and list. */
  defaultLayout?: TaxonomyLayout;
  search: string;
  onSearchChange: (value: string) => void;
  /** Optional edit dialog content + handlers */
  onEditRequest?: (id: string) => void;
  editingId?: string | null;
  editTitle?: string;
  editForm?: React.ReactNode;
  onCloseEdit?: () => void;
  onSaveEdit?: () => void;
  editSubmitDisabled?: boolean;
  /** Drag-and-drop reorder (list view). Pass ordered ids after drop. */
  onReorder?: (orderedIds: string[]) => void;
};

export function TaxonomyManager({
  title,
  description,
  eyebrow = "Catalog",
  icon: Icon,
  itemLabel,
  items,
  searchPlaceholder,
  form,
  onSubmit,
  submitDisabled,
  busy,
  saved,
  error,
  onDismissSaved,
  onDismissError,
  onToggle,
  onDeleteRequest,
  pendingDelete,
  onCloseDelete,
  onConfirmDelete,
  emptyTitle,
  emptyDescription,
  defaultLayout = "list",
  search,
  onSearchChange,
  onEditRequest,
  editingId,
  editTitle,
  editForm,
  onCloseEdit,
  onSaveEdit,
  editSubmitDisabled,
  onReorder,
}: TaxonomyManagerProps) {
  const [layout, setLayout] = useState<TaxonomyLayout>(defaultLayout);
  const [dragId, setDragId] = useState<string | null>(null);
  const dragOverId = useRef<string | null>(null);
  const activeCount = items.filter((i) => i.active).length;

  const handleDropReorder = (targetId: string) => {
    if (!onReorder || !dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    const ids = items.map((i) => i.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) {
      setDragId(null);
      return;
    }
    const next = [...ids];
    next.splice(from, 1);
    next.splice(to, 0, dragId);
    onReorder(next);
    setDragId(null);
  };

  return (
    <DashboardPage className="space-y-6">
      <DashboardPageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <div className="flex items-center gap-3 text-right">
            <div className="hidden sm:block">
              <p className="text-[9px] font-black uppercase tracking-widest text-charcoal/35">
                Total
              </p>
              <p className="font-serif text-lg font-black leading-none text-indigo">
                {items.length}
              </p>
            </div>
            <div className="hidden h-8 w-px bg-indigo/10 sm:block" />
            <div className="hidden sm:block">
              <p className="text-[9px] font-black uppercase tracking-widest text-charcoal/35">
                Active
              </p>
              <p className="font-serif text-lg font-black leading-none text-terracotta">
                {activeCount}
              </p>
            </div>
          </div>
        }
      />

      {saved ? (
        <Alert
          variant="success"
          title={`${itemLabel} saved`}
          onDismiss={onDismissSaved}
        />
      ) : null}
      {error ? (
        <Alert variant="danger" title={error} onDismiss={onDismissError} />
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,340px)_1fr]">
        <Panel
          title={`Add ${itemLabel}`}
          description={`Create a new ${itemLabel.toLowerCase()} for the catalog`}
          padding="md"
          rounded="3xl"
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            {form}
            <Button
              type="submit"
              size="md"
              disabled={submitDisabled || busy}
              className="w-full sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Add {itemLabel}
            </Button>
          </form>
        </Panel>

        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-[1.35rem] border border-indigo/10 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold text-charcoal/50">
              {items.length} {itemLabel.toLowerCase()}
              {items.length === 1 ? "" : "s"}
              {onReorder && layout === "list" ? " · drag to reorder" : ""}
            </p>
            <div className="flex items-center gap-2">
              <SearchInput
                value={search}
                onChange={onSearchChange}
                placeholder={searchPlaceholder ?? `Search ${title.toLowerCase()}…`}
                accent="terracotta"
                containerClassName="w-full sm:w-56 flex-none min-w-0"
              />
              <div
                className="flex shrink-0 gap-1 rounded-[1.1rem] border border-indigo/10 bg-white p-1"
                role="group"
                aria-label="Layout"
              >
                <button
                  type="button"
                  onClick={() => setLayout("list")}
                  className={cn(
                    "rounded-xl p-2 transition-colors",
                    layout === "list"
                      ? "bg-terracotta text-white shadow-sm shadow-terracotta/20"
                      : "text-charcoal/40 hover:bg-cream hover:text-charcoal"
                  )}
                  aria-label="List layout"
                  aria-pressed={layout === "list"}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLayout("grid")}
                  className={cn(
                    "rounded-xl p-2 transition-colors",
                    layout === "grid"
                      ? "bg-terracotta text-white shadow-sm shadow-terracotta/20"
                      : "text-charcoal/40 hover:bg-cream hover:text-charcoal"
                  )}
                  aria-label="Grid layout"
                  aria-pressed={layout === "grid"}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {items.length === 0 ? (
            <EmptyState
              icon={<Icon className="h-8 w-8 text-terracotta/40" />}
              title={emptyTitle ?? `No ${title.toLowerCase()} yet`}
              description={
                emptyDescription ??
                `Add your first ${itemLabel.toLowerCase()} using the form.`
              }
            />
          ) : layout === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <TaxonomyCard
                  key={item.id}
                  item={item}
                  onToggle={onToggle}
                  onDeleteRequest={onDeleteRequest}
                  onEditRequest={onEditRequest}
                />
              ))}
            </div>
          ) : (
            <Panel padding="none" rounded="3xl">
              <div className="divide-y divide-indigo/5">
                {items.map((item) => (
                  <TaxonomyListRow
                    key={item.id}
                    item={item}
                    onToggle={onToggle}
                    onDeleteRequest={onDeleteRequest}
                    onEditRequest={onEditRequest}
                    draggable={Boolean(onReorder)}
                    dragging={dragId === item.id}
                    onDragStart={() => setDragId(item.id)}
                    onDragOver={(e) => {
                      if (!onReorder) return;
                      e.preventDefault();
                      dragOverId.current = item.id;
                    }}
                    onDrop={() => handleDropReorder(item.id)}
                    onDragEnd={() => setDragId(null)}
                  />
                ))}
              </div>
            </Panel>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={onCloseDelete}
        onConfirm={onConfirmDelete}
        title={`Delete ${itemLabel.toLowerCase()}?`}
        description={
          pendingDelete
            ? `Delete "${pendingDelete.name}"? This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        tone="danger"
      />

      {onCloseEdit && editForm ? (
        <Dialog
          open={Boolean(editingId)}
          onClose={onCloseEdit}
          title={editTitle ?? `Edit ${itemLabel}`}
          description={`Update this ${itemLabel.toLowerCase()}`}
          className="max-w-lg"
          footer={
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onCloseEdit}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={editSubmitDisabled || busy}
                onClick={() => onSaveEdit?.()}
              >
                Save changes
              </Button>
            </div>
          }
        >
          <div className="space-y-4">{editForm}</div>
        </Dialog>
      ) : null}
    </DashboardPage>
  );
}

function TaxonomyListRow({
  item,
  onToggle,
  onDeleteRequest,
  onEditRequest,
  draggable,
  dragging,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: {
  item: TaxonomyRow;
  onToggle: (id: string, active: boolean) => void;
  onDeleteRequest: (id: string, name: string) => void;
  onEditRequest?: (id: string) => void;
  draggable?: boolean;
  dragging?: boolean;
  onDragStart?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: () => void;
  onDragEnd?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-sand/30 sm:gap-4 sm:px-5",
        dragging && "bg-sand/40 opacity-50"
      )}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    >
      {draggable ? (
        <span
          className="shrink-0 cursor-grab text-charcoal/30 active:cursor-grabbing"
          aria-hidden
        >
          <GripVertical className="h-4 w-4" />
        </span>
      ) : null}
      {item.leading ? (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo/5 bg-sand/50 text-xl">
          {item.leading}
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate font-serif text-base font-black text-charcoal">
          {item.title}
        </p>
        {item.subtitle ? (
          <p className="mt-0.5 truncate text-[10px] font-semibold text-charcoal/40">
            {item.subtitle}
          </p>
        ) : null}
      </div>
      <Badge tone={item.active ? "success" : "neutral"} size="sm" className="hidden sm:inline-flex">
        {item.active ? "Active" : "Inactive"}
      </Badge>
      <div className="flex shrink-0 items-center gap-1.5">
        {item.trailing}
        {onEditRequest ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onEditRequest(item.id)}
            aria-label={`Edit ${item.title}`}
            className="px-2"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        ) : null}
        <Switch
          checked={item.active}
          onCheckedChange={() => onToggle(item.id, item.active)}
          size="sm"
          accent="terracotta"
          aria-label={`Toggle ${item.title}`}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onDeleteRequest(item.id, item.title)}
          aria-label={`Delete ${item.title}`}
          className="px-2 text-charcoal/40 hover:text-rose-500"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function TaxonomyCard({
  item,
  onToggle,
  onDeleteRequest,
  onEditRequest,
}: {
  item: TaxonomyRow;
  onToggle: (id: string, active: boolean) => void;
  onDeleteRequest: (id: string, name: string) => void;
  onEditRequest?: (id: string) => void;
}) {
  return (
    <AdminCard
      accent={item.active ? "terracotta" : "gold"}
      interactive={false}
      footer={
        <>
          <div className="flex min-w-0 items-center gap-1.5">
            {item.trailing}
            {onEditRequest ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onEditRequest(item.id)}
                aria-label={`Edit ${item.title}`}
                className="px-2"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            ) : null}
            <Switch
              checked={item.active}
              onCheckedChange={() => onToggle(item.id, item.active)}
              size="sm"
              accent="terracotta"
              aria-label={`Toggle ${item.title}`}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onDeleteRequest(item.id, item.title)}
            aria-label={`Delete ${item.title}`}
            className="px-2 text-charcoal/40 hover:text-rose-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        {item.leading ? (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo/5 bg-sand/40 text-lg">
            {item.leading}
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-serif text-lg font-black text-charcoal">
              {item.title}
            </h3>
            <Badge tone={item.active ? "success" : "neutral"} size="sm">
              {item.active ? "Active" : "Inactive"}
            </Badge>
          </div>
          {item.subtitle ? (
            <p className="mt-1 text-[11px] font-semibold leading-relaxed text-charcoal/45">
              {item.subtitle}
            </p>
          ) : null}
        </div>
      </div>
    </AdminCard>
  );
}

export default TaxonomyManager;
