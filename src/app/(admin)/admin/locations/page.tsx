"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { useApp } from "@/context/AppContext";
import { ImagePlus, MapPin } from "@/lib/icons/lucide";
import { CustomSelect, TextInput } from "@/components/ui";
import { TaxonomyManager } from "@/features/admin";
import { cityCoverImage } from "@/constants/city-images";
import { INDIAN_STATE_OPTIONS } from "@/constants/indian-states";
import type { Location } from "@/types";

const EMPTY_FORM = {
  city: "",
  state: "",
};

export default function AdminLocationsPage() {
  const {
    locations,
    createLocation,
    updateLocation,
    uploadCityCover,
    deleteLocation,
    addLog,
    userEmail,
  } = useApp();
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [editing, setEditing] = useState<Location | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const stateOptions = useMemo(() => {
    const known = new Set<string>(INDIAN_STATE_OPTIONS.map((o) => o.value));
    const extras = locations
      .map((l) => l.state.trim())
      .filter((s) => s && !known.has(s))
      .filter((s, i, arr) => arr.indexOf(s) === i)
      .map((s) => ({ label: s, value: s }));
    return [...INDIAN_STATE_OPTIONS, ...extras];
  }, [locations]);

  const handleUpload = useCallback(
    async (id: string, city: string, file: File) => {
      setUploadingId(id);
      setError(null);
      try {
        await uploadCityCover(id, file);
        addLog({
          action: "City Cover Updated",
          performedBy: userEmail,
          role: "Admin",
          target: city,
        });
      } catch (err) {
        handleClientError(err, { fallback: "Unable to upload city image" });
      } finally {
        setUploadingId(null);
      }
    },
    [uploadCityCover, addLog, userEmail]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = [...locations]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.city.localeCompare(b.city))
      .map((loc) => {
        const cover = loc.coverImageUrl?.trim() || cityCoverImage(loc.city);
        return {
          id: loc.id,
          title: loc.city,
          subtitle: `${loc.state}, India · ${loc.propertyCount} properties · /${loc.slug}`,
          leading: (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="w-full h-full object-cover rounded-xl" />
          ),
          trailing: (
            <div className="flex items-center gap-1">
              <input
                ref={(el) => {
                  fileInputs.current[loc.id] = el;
                }}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void handleUpload(loc.id, loc.city, file);
                }}
              />
              <button
                type="button"
                disabled={uploadingId === loc.id || busy}
                onClick={() => fileInputs.current[loc.id]?.click()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-terracotta/20 bg-terracotta/5 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wide text-terracotta transition-colors hover:bg-terracotta hover:text-white disabled:opacity-50"
                aria-label={`Upload cover for ${loc.city}`}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {uploadingId === loc.id ? "…" : "Cover"}
              </button>
            </div>
          ),
          active: loc.active,
        };
      });
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.subtitle?.toLowerCase().includes(q) ?? false)
    );
  }, [locations, search, uploadingId, busy, handleUpload]);

  const handleAdd = async () => {
    if (!form.city.trim() || !form.state.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await createLocation({
        city: form.city.trim(),
        state: form.state.trim(),
        country: "India",
      });
      addLog({
        action: "Location Added",
        performedBy: userEmail,
        role: "Admin",
        target: `${form.city}, ${form.state}`,
      });
      setForm(EMPTY_FORM);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to add location" });
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (id: string, active: boolean) => {
    try {
      await updateLocation(id, { active: !active });
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update location" });
    }
  };

  const openEdit = (id: string) => {
    const loc = locations.find((l) => l.id === id);
    if (!loc) return;
    setEditing(loc);
    setEditForm({
      city: loc.city,
      state: loc.state,
    });
  };

  const saveEdit = async () => {
    if (!editing || !editForm.city.trim() || !editForm.state.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await updateLocation(editing.id, {
        city: editForm.city.trim(),
        state: editForm.state.trim(),
        country: "India",
      });
      addLog({
        action: "Location Updated",
        performedBy: userEmail,
        role: "Admin",
        target: editForm.city.trim(),
      });
      setEditing(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to update location" });
    } finally {
      setBusy(false);
    }
  };

  const reorder = async (orderedIds: string[]) => {
    try {
      await Promise.all(
        orderedIds.map((id, index) => updateLocation(id, { sortOrder: (index + 1) * 10 }))
      );
    } catch (err) {
      handleClientError(err, { fallback: "Unable to reorder locations" });
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete || busy) return;
    setBusy(true);
    try {
      await deleteLocation(pendingDelete.id);
      addLog({
        action: "Location Deleted",
        performedBy: userEmail,
        role: "Admin",
        target: pendingDelete.name,
      });
      setPendingDelete(null);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to delete location" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <TaxonomyManager
      eyebrow="Catalog"
      title="Locations"
      description="Cities and covers used across destinations, filters, and listing forms."
      icon={MapPin}
      defaultLayout="grid"
      itemLabel="Location"
      items={filtered}
      search={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search city or state…"
      busy={busy}
      saved={saved}
      error={error}
      onDismissSaved={() => setSaved(false)}
      onDismissError={() => setError(null)}
      submitDisabled={!form.city.trim() || !form.state.trim()}
      onSubmit={() => void handleAdd()}
      onToggle={(id, active) => void toggleActive(id, active)}
      onDeleteRequest={(id, name) => setPendingDelete({ id, name })}
      pendingDelete={pendingDelete}
      onCloseDelete={() => setPendingDelete(null)}
      onConfirmDelete={() => void confirmDelete()}
      onEditRequest={openEdit}
      editingId={editing?.id ?? null}
      editTitle={editing ? `Edit ${editing.city}` : undefined}
      onCloseEdit={() => setEditing(null)}
      onSaveEdit={() => void saveEdit()}
      editSubmitDisabled={!editForm.city.trim() || !editForm.state.trim()}
      onReorder={(ids) => void reorder(ids)}
      form={
        <div className="space-y-3">
          <TextInput
            value={form.city}
            onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            placeholder="City name"
            aria-label="City"
          />
          <CustomSelect
            options={stateOptions}
            value={form.state}
            onChange={(value) => setForm((f) => ({ ...f, state: value }))}
            placeholder="Select state"
            accent="terracotta"
            searchable
            buttonClassName="bg-cream border border-sand text-sm font-semibold px-3 py-2.5 rounded-xl"
          />
          <p className="text-[11px] font-semibold leading-relaxed text-charcoal/50">
            Country is always India. After adding a city, use{" "}
            <span className="text-terracotta">Cover</span> on the card to upload an image.
          </p>
        </div>
      }
      editForm={
        <div className="space-y-3">
          <TextInput
            value={editForm.city}
            onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
            placeholder="City"
          />
          <CustomSelect
            options={stateOptions}
            value={editForm.state}
            onChange={(value) => setEditForm((f) => ({ ...f, state: value }))}
            placeholder="Select state"
            accent="terracotta"
            searchable
            buttonClassName="bg-cream border border-sand text-sm font-semibold px-3 py-2.5 rounded-xl"
          />
        </div>
      }
    />
  );
}
