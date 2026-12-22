"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, GripVertical, Plus, Star, Trash, Upload } from "@/lib/icons/lucide";
import { FormField, TextInput, TextArea } from "@/components/ui/FormField";
import { Button } from "@/components/ui/Button";
import type { FormState, SetFormField } from "../types";

type MediaSeoStepProps = {
  form: FormState;
  set: SetFormField;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  uploading: boolean;
  uploadError: string | null;
  newImageUrl: string;
  setNewImageUrl: (url: string) => void;
  handleFileUpload: (files: FileList | null) => void;
  addImageUrl: (url: string) => void;
  removeImage: (index: number) => void;
  moveImage: (index: number, direction: -1 | 1) => void;
  setCoverImage: (index: number) => void;
  reorderImages: (fromIndex: number, toIndex: number) => void;
};

function MosaicPreview({ images }: { images: string[] }) {
  const slots = images.slice(0, 5);
  const extra = Math.max(0, images.length - 5);

  if (slots.length === 0) {
    return (
      <div className="flex h-36 items-center justify-center rounded-2xl border border-dashed border-sand bg-sand/20 text-[11px] font-bold text-charcoal/40">
        Mosaic preview appears after you add photos
      </div>
    );
  }

  return (
    <div
      className={`grid gap-1.5 overflow-hidden rounded-2xl border border-sand/70 bg-white p-1.5 ${
        slots.length === 1
          ? "h-40 grid-cols-1"
          : slots.length === 2
            ? "h-40 grid-cols-2"
            : slots.length === 3
              ? "h-44 grid-cols-2 grid-rows-2"
              : "h-44 grid-cols-4 grid-rows-2"
      }`}
    >
      {slots.map((src, idx) => {
        const isHero = idx === 0 && slots.length >= 3;
        const heroClass =
          slots.length === 3
            ? "row-span-2"
            : slots.length >= 4
              ? "col-span-2 row-span-2"
              : "";
        const isLast = idx === slots.length - 1 && extra > 0;

        return (
          <div
            key={`preview-${src}-${idx}`}
            className={`relative overflow-hidden rounded-xl bg-sand/30 ${isHero ? heroClass : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-full w-full object-cover" />
            <span className="absolute left-1.5 top-1.5 rounded bg-charcoal/70 px-1.5 py-0.5 text-[8px] font-black text-white">
              {idx === 0 ? "Cover" : idx + 1}
            </span>
            {isLast ? (
              <span className="absolute inset-0 flex items-center justify-center bg-charcoal/50 text-[10px] font-black text-white">
                +{extra} more
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function MediaSeoStep({
  form,
  set,
  fileInputRef,
  uploading,
  uploadError,
  newImageUrl,
  setNewImageUrl,
  handleFileUpload,
  addImageUrl,
  removeImage,
  moveImage,
  setCoverImage,
  reorderImages,
}: MediaSeoStepProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-lg font-serif font-black text-indigo">Photos & SEO</h2>
        <p className="mt-1 text-[11px] font-semibold text-charcoal/50">
          Drag to reorder. Photo 1 is the cover; the first five drive the profile mosaic.
        </p>
      </div>

      <div className="space-y-5 text-left">
        <div>
          <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-indigo/60">
            Profile mosaic preview
          </p>
          <MosaicPreview images={form.images} />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => void handleFileUpload(e.target.files)}
        />
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!uploading) fileInputRef.current?.click();
            }
          }}
          className="cursor-pointer space-y-3 rounded-3xl border border-dashed border-indigo/20 bg-sand/15 p-6 text-center transition-colors hover:border-terracotta/40"
        >
          <Upload className="mx-auto h-10 w-10 text-indigo/35" />
          <div>
            <p className="text-xs font-bold text-charcoal/60">
              {uploading ? "Uploading…" : "Click to upload images"}
            </p>
            <p className="mt-0.5 text-[10px] font-semibold text-charcoal/40">
              PNG, JPG, WebP, GIF · max 5MB each · or paste a URL below
            </p>
          </div>
        </div>

        {uploadError ? (
          <p className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
            {uploadError}
          </p>
        ) : null}

        <div className="flex gap-2">
          <TextInput
            type="text"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            placeholder="Add image URL (optional fallback)"
            className="flex-1"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => addImageUrl(newImageUrl)}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>

        {form.images.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-indigo/60">
                Showcase order · {form.images.length} photo
                {form.images.length === 1 ? "" : "s"}
              </p>
              <p className="text-[10px] font-semibold text-charcoal/45">
                Drag cards · first five appear in the mosaic
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {form.images.map((img, i) => {
                const inMosaic = i < 5;
                const isDragging = dragIndex === i;
                const isOver = overIndex === i && dragIndex !== i;

                return (
                  <div
                    key={`${img}-${i}`}
                    draggable
                    onDragStart={() => setDragIndex(i)}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setOverIndex(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setOverIndex(i);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIndex != null && dragIndex !== i) {
                        reorderImages(dragIndex, i);
                      }
                      setDragIndex(null);
                      setOverIndex(null);
                    }}
                    className={`group relative aspect-[4/3] cursor-grab overflow-hidden rounded-2xl border bg-sand/35 shadow-sm active:cursor-grabbing ${
                      i === 0
                        ? "border-terracotta ring-2 ring-terracotta/25"
                        : inMosaic
                          ? "border-indigo/25"
                          : "border-indigo/5"
                    } ${isDragging ? "opacity-40" : ""} ${
                      isOver ? "ring-2 ring-indigo/40" : ""
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="h-full w-full object-cover" />

                    <div className="absolute left-2 top-2 flex items-center gap-1">
                      <span className="flex items-center gap-0.5 rounded-md bg-charcoal/75 px-1.5 py-0.5 text-[9px] font-black text-white">
                        <GripVertical className="h-3 w-3 opacity-80" />
                        {i + 1}
                      </span>
                      {i === 0 ? (
                        <span className="flex items-center gap-0.5 rounded-md bg-terracotta px-1.5 py-0.5 text-[9px] font-black text-white">
                          <Star className="h-2.5 w-2.5 fill-white" /> Cover
                        </span>
                      ) : inMosaic ? (
                        <span className="rounded-md bg-indigo/90 px-1.5 py-0.5 text-[9px] font-black text-white">
                          Mosaic
                        </span>
                      ) : null}
                    </div>

                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-charcoal/80 to-transparent p-2 pt-6 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={i === 0}
                          onClick={() => moveImage(i, -1)}
                          className="rounded-lg bg-white/95 p-1.5 text-charcoal disabled:opacity-30 cursor-pointer"
                          aria-label="Move photo earlier"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={i === form.images.length - 1}
                          onClick={() => moveImage(i, 1)}
                          className="rounded-lg bg-white/95 p-1.5 text-charcoal disabled:opacity-30 cursor-pointer"
                          aria-label="Move photo later"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex gap-1">
                        {i !== 0 ? (
                          <button
                            type="button"
                            onClick={() => setCoverImage(i)}
                            className="rounded-lg bg-white/95 px-2 py-1 text-[9px] font-black uppercase tracking-wide text-indigo cursor-pointer"
                          >
                            Set cover
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => removeImage(i)}
                          className="rounded-lg bg-rose-600 p-1.5 text-white cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="rounded-2xl border border-amber-200/80 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            Upload at least one real photo before publish — stock placeholders are blocked so the
            Property Profile gallery stays accurate.
          </p>
        )}

        <div className="space-y-4 border-t border-sand/40 pt-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-indigo/60">
            Search Engine Optimization (SEO)
          </p>

          <div className="grid grid-cols-1 gap-4">
            <FormField label="SEO Title (Optional)">
              <TextInput
                value={form.seoTitle}
                onChange={(e) => set("seoTitle", e.target.value)}
                placeholder={form.title || "Auto-filled from property title"}
              />
            </FormField>

            <FormField label="SEO Description (Optional)">
              <TextArea
                value={form.seoDescription}
                onChange={(e) => set("seoDescription", e.target.value)}
                rows={3}
                placeholder="Max 160 chars for search engines..."
                maxLength={160}
              />
            </FormField>
          </div>
        </div>
      </div>
    </div>
  );
}
