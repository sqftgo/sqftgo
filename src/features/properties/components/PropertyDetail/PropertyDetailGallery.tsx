"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Property } from "@/types";
import {
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  Images,
  LayoutPanelLeft,
  X,
} from "@/lib/icons/lucide";
import { AnimatePresence, motion } from "framer-motion";

interface PropertyDetailGalleryProps {
  property: Property;
}

type LightboxMode = "carousel" | "grid";

export function PropertyDetailGallery({ property }: PropertyDetailGalleryProps) {
  const images = property.images?.filter(Boolean) ?? [];
  const imageCount = images.length;

  const [showLightbox, setShowLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxMode, setLightboxMode] = useState<LightboxMode>("carousel");
  const [mobileIndex, setMobileIndex] = useState(0);
  const [desktopFocus, setDesktopFocus] = useState(0);

  const thumbStripRef = useRef<HTMLDivElement>(null);
  const lightboxThumbRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const openLightbox = useCallback(
    (index: number, mode: LightboxMode = "carousel") => {
      if (imageCount === 0) return;
      setLightboxIndex(Math.max(0, Math.min(index, imageCount - 1)));
      setLightboxMode(mode);
      setShowLightbox(true);
    },
    [imageCount]
  );

  const closeLightbox = useCallback(() => setShowLightbox(false), []);

  const stepLightbox = useCallback(
    (delta: number) => {
      if (imageCount < 2) return;
      setLightboxIndex((prev) => (prev + delta + imageCount) % imageCount);
      setLightboxMode("carousel");
    },
    [imageCount]
  );

  const scrollThumbIntoView = useCallback(
    (container: HTMLDivElement | null, index: number) => {
      if (!container) return;
      const child = container.children[index] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    },
    []
  );

  useEffect(() => {
    if (!showLightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
      if (e.key === "g" || e.key === "G") setLightboxMode("grid");
      if (e.key === "c" || e.key === "C") setLightboxMode("carousel");
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [showLightbox, closeLightbox, stepLightbox]);

  useEffect(() => {
    if (showLightbox && lightboxMode === "carousel") {
      scrollThumbIntoView(lightboxThumbRef.current, lightboxIndex);
    }
  }, [showLightbox, lightboxMode, lightboxIndex, scrollThumbIntoView]);

  useEffect(() => {
    scrollThumbIntoView(thumbStripRef.current, desktopFocus);
  }, [desktopFocus, scrollThumbIntoView]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent, onSwipe: (delta: -1 | 1) => void) => {
    if (touchStartX.current == null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const dx = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 48) return;
    onSwipe(dx < 0 ? 1 : -1);
  };

  if (imageCount === 0) {
    return (
      <div className="mb-8 flex h-56 w-full items-center justify-center rounded-3xl border border-dashed border-sand bg-sand/20 text-sm font-bold text-charcoal/40 md:h-72">
        No photos uploaded for this listing
      </div>
    );
  }

  const mosaicSlots = images.slice(0, 5);
  const extraCount = Math.max(0, imageCount - 5);

  return (
    <>
      {/* Desktop: interactive showcase — focus stage + mosaic + filmstrip */}
      <div className="mb-8 hidden lg:block">
        <div className="overflow-hidden rounded-3xl border border-sand/60 bg-white shadow-sm">
          <div
            className={`grid gap-2 p-2 ${
              mosaicSlots.length === 1
                ? "h-[500px] grid-cols-1"
                : mosaicSlots.length === 2
                  ? "h-[460px] grid-cols-2"
                  : mosaicSlots.length === 3
                    ? "h-[500px] grid-cols-2 grid-rows-2"
                    : "h-[500px] grid-cols-4 grid-rows-2"
            }`}
          >
            {mosaicSlots.map((src, idx) => {
              const isHero = idx === 0 && mosaicSlots.length >= 3;
              const isLastVisible = idx === mosaicSlots.length - 1;
              const showMoreOverlay = isLastVisible && extraCount > 0;
              const heroClass =
                mosaicSlots.length === 3
                  ? "row-span-2"
                  : mosaicSlots.length >= 4
                    ? "col-span-2 row-span-2"
                    : "";
              const isFocused = desktopFocus === idx;

              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onMouseEnter={() => setDesktopFocus(idx)}
                  onFocus={() => setDesktopFocus(idx)}
                  onClick={() => openLightbox(idx, showMoreOverlay ? "grid" : "carousel")}
                  className={`group relative overflow-hidden rounded-2xl bg-sand/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 ${
                    isHero ? heroClass : ""
                  } ${isFocused ? "ring-2 ring-terracotta/70 ring-offset-1" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${property.title} — photo ${idx + 1}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="pointer-events-none absolute inset-0 bg-charcoal/0 transition-colors group-hover:bg-charcoal/10" />
                  {idx === 0 ? (
                    <span className="absolute left-3 top-3 rounded-lg bg-charcoal/70 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-white backdrop-blur-sm">
                      Cover
                    </span>
                  ) : null}
                  {showMoreOverlay ? (
                    <span className="absolute inset-0 flex flex-col items-center justify-center bg-charcoal/55 text-white backdrop-blur-[1px]">
                      <Images className="mb-2 h-5 w-5" />
                      <span className="font-serif text-lg font-black">+{extraCount}</span>
                      <span className="mt-0.5 text-[10px] font-bold uppercase tracking-widest">
                        View all
                      </span>
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Filmstrip + actions */}
          <div className="flex items-center gap-3 border-t border-sand/50 bg-cream/40 px-3 py-3">
            <div
              ref={thumbStripRef}
              className="flex flex-1 gap-2 overflow-x-auto no-scrollbar"
            >
              {images.map((img, idx) => (
                <button
                  key={`strip-${img}-${idx}`}
                  type="button"
                  onClick={() => {
                    setDesktopFocus(Math.min(idx, mosaicSlots.length - 1));
                    openLightbox(idx, "carousel");
                  }}
                  onMouseEnter={() => {
                    if (idx < mosaicSlots.length) setDesktopFocus(idx);
                  }}
                  className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                    desktopFocus === idx
                      ? "border-terracotta opacity-100"
                      : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="h-full w-full object-cover" />
                  <span className="absolute bottom-1 left-1 rounded bg-charcoal/70 px-1 text-[8px] font-black text-white">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => openLightbox(desktopFocus, "carousel")}
                className="flex items-center gap-1.5 rounded-xl border border-sand bg-white px-3 py-2 text-[10px] font-black uppercase tracking-wider text-indigo transition hover:border-terracotta/30 cursor-pointer"
              >
                <LayoutPanelLeft className="h-3.5 w-3.5 text-terracotta" />
                Focus
              </button>
              <button
                type="button"
                onClick={() => openLightbox(0, "grid")}
                className="flex items-center gap-1.5 rounded-xl bg-indigo px-3 py-2 text-[10px] font-black uppercase tracking-wider text-white transition hover:bg-indigo-hover cursor-pointer"
              >
                <Grid2X2 className="h-3.5 w-3.5" />
                All {imageCount}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-2 truncate text-[10px] font-semibold text-charcoal/45">
          Photo {Math.min(desktopFocus + 1, imageCount)} of {imageCount} · hover mosaic or filmstrip
          to preview · open Focus or All to browse
        </p>
      </div>

      {/* Mobile / tablet carousel with swipe */}
      <div className="mb-6 lg:hidden">
        <div
          className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-sand/50 bg-sand/20 shadow-sm"
          onTouchStart={onTouchStart}
          onTouchEnd={(e) =>
            onTouchEnd(e, (delta) =>
              setMobileIndex((prev) => (prev + delta + imageCount) % imageCount)
            )
          }
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.img
              key={mobileIndex}
              src={images[mobileIndex]}
              alt={`${property.title} — photo ${mobileIndex + 1}`}
              initial={{ opacity: 0.35 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.35 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-0 h-full w-full object-cover"
              onClick={() => openLightbox(mobileIndex, "carousel")}
            />
          </AnimatePresence>

          {imageCount > 1 ? (
            <>
              <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setMobileIndex((prev) => (prev - 1 + imageCount) % imageCount)
                  }
                  className="pointer-events-auto rounded-xl border border-sand/50 bg-white/95 p-2 text-charcoal shadow-md active:scale-90"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileIndex((prev) => (prev + 1) % imageCount)}
                  className="pointer-events-auto rounded-xl border border-sand/50 bg-white/95 p-2 text-charcoal shadow-md active:scale-90"
                  aria-label="Next photo"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3">
                <div className="flex max-w-[50%] gap-1.5 overflow-hidden">
                  {images.slice(0, 10).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setMobileIndex(i)}
                      className={`h-1.5 rounded-full transition-all ${
                        i === mobileIndex ? "w-5 bg-white" : "w-1.5 bg-white/45"
                      }`}
                      aria-label={`Go to photo ${i + 1}`}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openLightbox(mobileIndex, "grid")}
                    className="rounded-lg bg-charcoal/75 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-white backdrop-blur-sm"
                  >
                    Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => openLightbox(mobileIndex, "carousel")}
                    className="rounded-lg bg-charcoal/75 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-white backdrop-blur-sm"
                  >
                    {mobileIndex + 1}/{imageCount}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* Fullscreen lightbox — carousel or all-photos grid */}
      <AnimatePresence>
        {showLightbox ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col bg-charcoal/96 p-4 backdrop-blur-md md:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Photo showcase"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4 text-white">
              <div className="min-w-0 text-left">
                <h4 className="truncate font-serif text-sm font-black text-sand md:text-base">
                  {property.title}
                </h4>
                <span className="text-[10px] text-white/55 md:text-xs">
                  {property.locality}, {property.city}
                  {lightboxMode === "carousel"
                    ? ` · Photo ${lightboxIndex + 1} of ${imageCount}`
                    : ` · ${imageCount} photos`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden items-center rounded-xl border border-white/15 bg-white/5 p-1 sm:flex">
                  <button
                    type="button"
                    onClick={() => setLightboxMode("carousel")}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
                      lightboxMode === "carousel"
                        ? "bg-white text-indigo"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    <LayoutPanelLeft className="h-3.5 w-3.5" />
                    Focus
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxMode("grid")}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
                      lightboxMode === "grid"
                        ? "bg-white text-indigo"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    <Grid2X2 className="h-3.5 w-3.5" />
                    All
                  </button>
                </div>
                <button
                  type="button"
                  onClick={closeLightbox}
                  className="rounded-full p-2 text-white transition-colors hover:bg-white/10 cursor-pointer"
                  aria-label="Close gallery"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            {lightboxMode === "grid" ? (
              <div className="mt-4 flex-1 overflow-y-auto">
                <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 pb-6 sm:grid-cols-3 md:grid-cols-4">
                  {images.map((img, idx) => (
                    <button
                      key={`grid-${img}-${idx}`}
                      type="button"
                      onClick={() => {
                        setLightboxIndex(idx);
                        setLightboxMode("carousel");
                      }}
                      className={`group relative aspect-[4/3] overflow-hidden rounded-2xl border-2 transition cursor-pointer ${
                        lightboxIndex === idx
                          ? "border-terracotta"
                          : "border-transparent hover:border-white/30"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={`${property.title} — photo ${idx + 1}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span className="absolute bottom-2 left-2 rounded-md bg-charcoal/70 px-1.5 py-0.5 text-[9px] font-black text-white">
                        {idx + 1}
                      </span>
                      {idx === 0 ? (
                        <span className="absolute right-2 top-2 rounded-md bg-terracotta px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                          Cover
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div
                  className="relative my-4 flex max-h-[70vh] flex-1 items-center justify-center"
                  onTouchStart={onTouchStart}
                  onTouchEnd={(e) => onTouchEnd(e, stepLightbox)}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={lightboxIndex}
                      src={images[lightboxIndex]}
                      alt={`${property.title} — photo ${lightboxIndex + 1}`}
                      initial={{ opacity: 0, scale: 0.985 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.985 }}
                      transition={{ duration: 0.2 }}
                      className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
                    />
                  </AnimatePresence>

                  {imageCount > 1 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => stepLightbox(-1)}
                        className="absolute left-1 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 md:left-4 cursor-pointer"
                        aria-label="Previous photo"
                      >
                        <ChevronLeft className="h-6 w-6" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepLightbox(1)}
                        className="absolute right-1 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 md:right-4 cursor-pointer"
                        aria-label="Next photo"
                      >
                        <ChevronRight className="h-6 w-6" />
                      </button>
                    </>
                  ) : null}
                </div>

                <div
                  ref={lightboxThumbRef}
                  className="mx-auto flex max-w-4xl gap-2.5 overflow-x-auto py-2 no-scrollbar"
                >
                  {images.map((img, idx) => (
                    <button
                      key={`lb-${img}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all md:h-14 md:w-20 cursor-pointer ${
                        lightboxIndex === idx
                          ? "border-terracotta opacity-100"
                          : "border-transparent opacity-45 hover:opacity-85"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
