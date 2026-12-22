"use client";

import React, { useEffect, useMemo, useState } from "react";
import { handleClientError } from "@/lib/errors/handle-client-error";
import { useRouter } from "next/navigation";
import type { Property } from "@/types";
import { useApp } from "@/context/AppContext";
import {
  PROPERTY_TYPES,
  FURNISHING_OPTIONS,
  AMENITIES as AMENITY_FALLBACK,
} from "@/constants";
import { useActiveCities } from "@/hooks/useActiveCities";
import CustomSelect from "@/components/ui/CustomSelect";
import { FormField, TextInput, TextArea } from "@/components/ui/FormField";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/SearchInput";
import { PropertyCard } from "@/features/properties/components/PropertyCard";
import {
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Save,
  Eye,
  Send,
  Check,
  ArrowLeft,
  X,
} from "@/lib/icons/lucide";
import { motion, AnimatePresence } from "framer-motion";
import {
  hasMapCoordinates,
  isResidentialPropertyType,
  listingPublishAccuracyErrors,
} from "@/lib/property-listing-accuracy";
import { uploadPropertyImage } from "@/lib/uploads/propertyImage";
import { CREATE_STEPS, PURPOSES, STATUSES, labelClassName, selectBtnClass } from "./constants";
import {
  emptyForm,
  propertyToForm,
  toSubmitData,
  type FormState,
  type PropertyFormProps,
} from "./types";
import { BasicInfoStep } from "./steps/BasicInfoStep";
import { LocationDetailsStep } from "./steps/LocationDetailsStep";
import { PricingStep } from "./steps/PricingStep";
import { AmenitiesStep } from "./steps/AmenitiesStep";
import { MediaSeoStep } from "./steps/MediaSeoStep";
import { ReviewStep } from "./steps/ReviewStep";

export type { PropertyFormProps, PropertyFormSubmitData } from "./types";

export function PropertyForm({
  mode,
  initialProperty,
  onSubmit,
  returnPath = "/dealer/dashboard/properties",
}: PropertyFormProps) {
  const router = useRouter();
  const { amenities, categories } = useApp();
  const { cityOptionsWithoutAll, findLocation, locationsReady } = useActiveCities();
  const amenityOptions = useMemo(() => {
    const live = amenities.filter((a) => a.active).map((a) => a.name);
    return live.length > 0 ? live : [...AMENITY_FALLBACK];
  }, [amenities]);
  const typeOptions = useMemo(() => {
    const live = categories
      .filter((c) => c.active)
      .map((c) => c.name)
      .filter((name) => (PROPERTY_TYPES as readonly string[]).includes(name));
    return live.length > 0 ? live : [...PROPERTY_TYPES];
  }, [categories]);
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState<"draft" | "published" | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(() =>
    mode === "edit" && initialProperty ? propertyToForm(initialProperty) : emptyForm()
  );

  useEffect(() => {
    if (mode === "edit" && initialProperty) {
      setForm(propertyToForm(initialProperty));
    }
  }, [mode, initialProperty]);

  const set = (k: keyof FormState, v: FormState[keyof FormState]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const toggleAmenity = (a: string) =>
    set(
      "amenities",
      form.amenities.includes(a) ? form.amenities.filter((x) => x !== a) : [...form.amenities, a]
    );

  const addImageUrl = (url: string) => {
    if (url && url.startsWith("http")) {
      set("images", [...form.images, url]);
      setNewImageUrl("");
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files?.length || uploading) return;
    setUploadError(null);
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        urls.push(await uploadPropertyImage(file));
      }
      setForm((f) => ({ ...f, images: [...f.images, ...urls] }));
    } catch (err) {
      handleClientError(err, { fallback: "Image upload failed" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeImage = (index: number) => {
    set(
      "images",
      form.images.filter((_, i) => i !== index)
    );
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const next = index + direction;
    if (next < 0 || next >= form.images.length) return;
    const images = [...form.images];
    const [item] = images.splice(index, 1);
    images.splice(next, 0, item);
    set("images", images);
  };

  const setCoverImage = (index: number) => {
    if (index <= 0 || index >= form.images.length) return;
    const images = [...form.images];
    const [item] = images.splice(index, 1);
    images.unshift(item);
    set("images", images);
  };

  const reorderImages = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= form.images.length ||
      toIndex >= form.images.length
    ) {
      return;
    }
    const images = [...form.images];
    const [item] = images.splice(fromIndex, 1);
    images.splice(toIndex, 0, item);
    set("images", images);
  };

  const nearbyComplete = Boolean(
    form.nearbyHospital.trim() && form.nearbySchool.trim() && form.nearbyTransportation.trim()
  );
  const pinComplete = hasMapCoordinates({
    latitude: form.latitude !== "" ? Number(form.latitude) : null,
    longitude: form.longitude !== "" ? Number(form.longitude) : null,
  });
  const residential = isResidentialPropertyType(form.type);
  const residentialSpecsOk =
    !residential ||
    (Boolean(parseInt(form.bhk, 10)) && Boolean(parseInt(form.bathrooms, 10)));
  const photosOk = form.images.some((url) => url.startsWith("http"));
  const publishReady =
    listingPublishAccuracyErrors(toSubmitData(form, "Pending Review")).length === 0;

  const handleCreateSubmit = async (status: "Draft" | "Pending Review" = "Pending Review") => {
    if (saving) return;
    if (status !== "Draft" && !publishReady) {
      setSubmitError(
        listingPublishAccuracyErrors(toSubmitData(form, "Pending Review"))[0] ??
          "Complete all Property Profile fields before publishing."
      );
      return;
    }
    setSubmitError(null);
    setSaving(true);
    try {
      await onSubmit(toSubmitData(form, status));
      setSubmitted(status === "Draft" ? "draft" : "published");
      setTimeout(() => router.push(returnPath), 2000);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to save listing" });
    } finally {
      setSaving(false);
    }
  };

  const handleEditSave = async () => {
    if (saving) return;
    const nextStatus = form.status === "Draft" ? "Draft" : form.status;
    if (nextStatus !== "Draft" && !publishReady) {
      setSubmitError(
        listingPublishAccuracyErrors(toSubmitData(form, nextStatus))[0] ??
          "Complete all Property Profile fields before saving."
      );
      return;
    }
    setSubmitError(null);
    setSaving(true);
    try {
      await onSubmit(toSubmitData(form, form.status));
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        router.push(returnPath);
      }, 1500);
    } catch (err) {
      handleClientError(err, { fallback: "Unable to save listing" });
    } finally {
      setSaving(false);
    }
  };

  const canNext = [
    Boolean(form.title.trim() && form.type && form.description.trim().length >= 40),
    Boolean(
      form.city &&
        form.locality.trim() &&
        form.size &&
        nearbyComplete &&
        pinComplete &&
        residentialSpecsOk
    ),
    Boolean(form.price && parseInt(form.price, 10) > 0),
    true,
    photosOk,
    publishReady,
  ][step];

  const previewProperty: Property = {
    id: initialProperty?.id || "preview-id",
    title: form.title || "Untitled Property",
    price: parseInt(form.price, 10) || 0,
    type: form.type as Property["type"],
    purpose: (form.purpose === "buy" ? "sell" : form.purpose) as Property["purpose"],
    bhk: parseInt(form.bhk, 10) || undefined,
    bathrooms: parseInt(form.bathrooms, 10) || undefined,
    parking: parseInt(form.parking, 10) || undefined,
    yearBuilt: parseInt(form.yearBuilt, 10) || undefined,
    city: form.city,
    state: form.state,
    country: form.country || "India",
    locality: form.locality || "Locality",
    formattedAddress: form.formattedAddress || null,
    placeId: form.placeId || null,
    latitude: form.latitude !== "" ? Number(form.latitude) : null,
    longitude: form.longitude !== "" ? Number(form.longitude) : null,
    pinAdjusted: form.pinAdjusted,
    nearbyHospital: form.nearbyHospital.trim() || undefined,
    nearbySchool: form.nearbySchool.trim() || undefined,
    nearbyTransportation: form.nearbyTransportation.trim() || undefined,
    size: parseInt(form.size, 10) || 0,
    furnished: form.furnished as Property["furnished"],
    description: form.description || "No description provided.",
    amenities: form.amenities,
    images: form.images.length > 0 ? form.images : [],
    ownerName: initialProperty?.ownerName || "Dealer preview",
    ownerPhone: initialProperty?.ownerPhone || "+91 99000 99000",
    inquiryCount: initialProperty?.inquiryCount || 0,
    status: form.status,
    reraApproved: !!form.reraId,
    reraId: form.reraId || undefined,
    featured: initialProperty?.featured ?? false,
  };

  const previewModal = (
    <AnimatePresence>
      {isPreviewOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsPreviewOpen(false)}
            className="fixed inset-0 bg-charcoal/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="bg-cream border border-sand/80 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto no-scrollbar shadow-2xl relative z-10 p-6 md:p-8 flex flex-col space-y-6"
          >
            <div className="flex justify-between items-start">
              <div className="text-left">
                <span className="text-[10px] font-black text-indigo/60 uppercase tracking-widest leading-none">
                  Double Format Preview
                </span>
                <h2 className="text-2xl font-serif font-black text-indigo mt-1">
                  {form.title || "Untitled Property"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="p-1.5 bg-white hover:bg-sand border border-sand rounded-xl text-charcoal/50 hover:text-charcoal cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-6 text-left">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <div className="space-y-2">
                  <p className="text-[10px] font-black text-indigo/60 uppercase tracking-widest">
                    1. Grid Format (Home / Browse Search Grid)
                  </p>
                  <div className="pointer-events-none bg-white p-3 rounded-2xl border border-sand shadow-sm">
                    <PropertyCard property={previewProperty} layout="grid" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-black text-indigo/60 uppercase tracking-widest">
                    2. List Format (Browse Search List View)
                  </p>
                  <div className="pointer-events-none bg-white p-3 rounded-2xl border border-sand shadow-sm">
                    <PropertyCard property={previewProperty} layout="list" />
                  </div>
                </div>
              </div>


            </div>

            <div className="flex justify-end pt-4 border-t border-sand/50">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="px-6 py-2.5 bg-indigo text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-indigo-hover transition-colors cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (mode === "create" && submitted) {
    return (
      <div className="min-h-full flex items-center justify-center p-8 bg-cream">
        <div className="bg-white/80 border border-indigo/10 rounded-3xl p-12 max-w-sm w-full text-center shadow-md">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 border ${
              submitted === "published"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                : "bg-indigo/10 border-indigo/20 text-indigo"
            }`}
          >
            {submitted === "published" ? (
              <CheckCircle2 className="w-8 h-8" />
            ) : (
              <Save className="w-8 h-8" />
            )}
          </div>
          <h2 className="text-2xl font-serif font-black text-charcoal mb-2">
            {submitted === "published" ? "Listing Submitted!" : "Draft Saved!"}
          </h2>
          <p className="text-charcoal/50 text-sm font-semibold">
            {submitted === "published"
              ? "Your property is pending admin review. You'll be notified once it goes live."
              : "Your draft has been successfully saved. Redirecting to your properties..."}
          </p>
        </div>
      </div>
    );
  }

  if (mode === "create") {
    return (
      <div className="p-6 md:p-8 bg-cream min-h-screen text-charcoal">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8 border-b border-sand/40 pb-5">
            <div>
              <h1 className="text-3xl font-serif font-black text-indigo tracking-tight">
                Add New Property
              </h1>
              <p className="text-charcoal/50 text-xs font-semibold mt-1">
                Complete the wizard to publish your listing or save as draft.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsPreviewOpen(true)}
            >
              <Eye className="w-4 h-4" /> Preview both formats
            </Button>
          </div>

          {submitError ? (
            <Alert variant="danger" title="Could not save listing" description={submitError} className="mb-6" />
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="flex flex-row lg:flex-col gap-3 lg:col-span-3 overflow-x-auto no-scrollbar pb-3 lg:pb-0">
              {CREATE_STEPS.map((s, i) => {
                const Icon = s.icon;
                const isCurrent = i === step;
                const isCompleted = i < step;
                return (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => i <= step && setStep(i)}
                    className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl text-left border transition-all duration-200 shrink-0 w-auto lg:w-full select-none cursor-pointer ${
                      isCurrent
                        ? "bg-indigo border-indigo text-white shadow-md shadow-indigo/15 scale-[1.02]"
                        : isCompleted
                          ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-700"
                          : "bg-white border-sand text-charcoal/50 hover:border-indigo/25"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                        isCurrent
                          ? "bg-white/10 border-white/20 text-white"
                          : isCompleted
                            ? "bg-emerald-100/50 border-emerald-200 text-emerald-600"
                            : "bg-sand/15 border-sand text-charcoal/40"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-4 h-4 stroke-[3]" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="hidden sm:block lg:flex flex-col text-left">
                      <span className="text-[10px] font-black uppercase tracking-wider leading-none">
                        {s.title}
                      </span>
                      <span
                        className={`text-[9px] font-semibold mt-1.5 leading-none ${
                          isCurrent
                            ? "text-white/60"
                            : isCompleted
                              ? "text-emerald-600/70"
                              : "text-charcoal/35"
                        }`}
                      >
                        {s.desc}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-white/80 border border-indigo/10 rounded-3xl p-6 md:p-8 shadow-sm lg:col-span-9">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div
                    key="s0"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <BasicInfoStep form={form} set={set} typeOptions={typeOptions} />
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="s1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <LocationDetailsStep form={form} set={set} />
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="s2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <PricingStep form={form} set={set} />
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="s3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <AmenitiesStep
                      form={form}
                      amenityOptions={amenityOptions}
                      toggleAmenity={toggleAmenity}
                    />
                  </motion.div>
                )}

                {step === 4 && (
                  <motion.div
                    key="s4"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <MediaSeoStep
                      form={form}
                      set={set}
                      fileInputRef={fileInputRef}
                      uploading={uploading}
                      uploadError={uploadError}
                      newImageUrl={newImageUrl}
                      setNewImageUrl={setNewImageUrl}
                      handleFileUpload={handleFileUpload}
                      addImageUrl={addImageUrl}
                      removeImage={removeImage}
                      moveImage={moveImage}
                      setCoverImage={setCoverImage}
                      reorderImages={reorderImages}
                    />
                  </motion.div>
                )}

                {step === 5 && (
                  <motion.div
                    key="s5"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <ReviewStep form={form} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-center justify-between border-t border-sand/50 pt-6 mt-8">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </Button>

                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCreateSubmit("Draft")}
                    disabled={saving}
                  >
                    <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save Draft"}
                  </Button>

                  {step < CREATE_STEPS.length - 1 ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => canNext && setStep((s) => s + 1)}
                      disabled={!canNext}
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => publishReady && void handleCreateSubmit("Pending Review")}
                      disabled={!publishReady || saving}
                      className="bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/15"
                    >
                      <Send className="w-4 h-4" /> Publish Listing
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {previewModal}
      </div>
    );
  }

  // Edit mode ΓÇö flat card layout
  return (
    <div className="p-6 md:p-8 bg-cream min-h-screen text-charcoal">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8 border-b border-sand/40 pb-5 bg-white/60 border border-indigo/10 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center gap-3.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.back()}
              aria-label="Go back"
              className="px-2.5"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="text-left">
              <h1 className="text-2xl font-serif font-black text-indigo">Edit Property</h1>
              <p className="text-charcoal/50 text-xs font-semibold mt-0.5">
                Modify the listing specifications below.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPreviewOpen(true)}
          >
            <Eye className="w-4 h-4" /> Preview both formats
          </Button>
        </div>

        {submitError ? (
          <Alert
            variant="danger"
            title="Could not save listing"
            description={submitError}
            className="mb-6 text-left"
          />
        ) : null}

        {saved && (
          <Alert
            variant="success"
            title="Changes saved successfully!"
            description="Redirecting..."
            className="mb-6 text-left"
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-9 space-y-6">
            <div className="bg-white/80 border border-indigo/10 rounded-3xl p-6 md:p-8 shadow-sm space-y-5 text-left">
              <div>
                <h3 className="text-base font-serif font-black text-indigo">Basic Information</h3>
                <p className="text-charcoal/45 text-[10px] font-semibold mt-0.5">
                  Title, type, listing purpose, and description details.
                </p>
              </div>

              <div className="space-y-4">
                <FormField label="Property Title" required>
                  <TextInput
                    value={form.title}
                    onChange={(e) => set("title", e.target.value)}
                    placeholder="e.g. Ultra Luxury Lake-Facing Villa"
                  />
                </FormField>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Property Type">
                    <CustomSelect
                      options={typeOptions.map((t) => ({ label: t, value: t }))}
                      value={form.type}
                      onChange={(val) => set("type", val)}
                      buttonClassName={selectBtnClass}
                    />
                  </FormField>

                  <FormField label="Listing Purpose">
                    <CustomSelect
                      options={PURPOSES}
                      value={form.purpose}
                      onChange={(val) => set("purpose", val)}
                      buttonClassName={selectBtnClass}
                    />
                  </FormField>
                </div>

                <FormField label="Description" required>
                  <TextArea
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    rows={5}
                  />
                </FormField>

                <FormField label="RERA ID (Optional)">
                  <TextInput
                    value={form.reraId}
                    onChange={(e) => set("reraId", e.target.value)}
                  />
                </FormField>
              </div>
            </div>

            <div className="bg-white/80 border border-indigo/10 rounded-3xl p-6 md:p-8 shadow-sm space-y-5 text-left">
              <div>
                <h3 className="text-base font-serif font-black text-indigo">
                  Location & Specifications
                </h3>
                <p className="text-charcoal/45 text-[10px] font-semibold mt-0.5">
                  Physical location specifications and layout parameters.
                </p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField label="City">
                    <CustomSelect
                      options={cityOptionsWithoutAll}
                      value={form.city}
                      onChange={(val) => {
                        set("city", val);
                        const loc = findLocation(val);
                        if (loc) set("state", loc.state);
                      }}
                      searchable
                      placeholder={locationsReady ? "Select city" : "Loading cities…"}
                      buttonClassName={selectBtnClass}
                    />
                  </FormField>

                  <FormField label="Locality" required>
                    <SearchInput
                      value={form.locality}
                      onChange={(val) => set("locality", val)}
                      placeholder="Locality / area"
                      accent="terracotta"
                      containerClassName="w-full min-w-0"
                    />
                  </FormField>

                  <FormField label="State">
                    <TextInput
                      value={form.state}
                      onChange={(e) => set("state", e.target.value)}
                    />
                  </FormField>
                </div>

                <div>
                  <p className="text-[10px] font-black text-indigo/60 uppercase tracking-widest mb-3">
                    Nearby landmarks
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField label="Hospital" required hint="Closest hospital or medical facility.">
                      <TextInput
                        value={form.nearbyHospital}
                        onChange={(e) => set("nearbyHospital", e.target.value)}
                        placeholder="e.g. GBH American Hospital, 2 km"
                      />
                    </FormField>
                    <FormField label="School" required hint="Closest school or academy.">
                      <TextInput
                        value={form.nearbySchool}
                        onChange={(e) => set("nearbySchool", e.target.value)}
                        placeholder="e.g. Seedling Public School, 1 km"
                      />
                    </FormField>
                    <FormField label="Transportation" required hint="Closest bus, railway, or highway access.">
                      <TextInput
                        value={form.nearbyTransportation}
                        onChange={(e) => set("nearbyTransportation", e.target.value)}
                        placeholder="e.g. Udaipur City Bus Stand, 3 km"
                      />
                    </FormField>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Size (sq.ft.)" required>
                    <TextInput
                      type="number"
                      value={form.size}
                      onChange={(e) => set("size", e.target.value)}
                    />
                  </FormField>

                  <FormField label="Furnishing">
                    <CustomSelect
                      options={[...FURNISHING_OPTIONS].map((f) => ({ label: f, value: f }))}
                      value={form.furnished}
                      onChange={(val) => set("furnished", val)}
                      buttonClassName={selectBtnClass}
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-sand/10 border border-indigo/5 p-4 rounded-2xl">
                  {(
                    [
                      ["bhk", "BHK"],
                      ["bathrooms", "Bathrooms"],
                      ["parking", "Parking"],
                      ["yearBuilt", "Year Built"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="flex flex-col gap-1.5">
                      <label className={labelClassName}>{label}</label>
                      <input
                        type="number"
                        value={form[key]}
                        onChange={(e) => set(key, e.target.value)}
                        className="w-full bg-white border border-indigo/10 text-charcoal text-xs font-semibold px-3 py-2.5 rounded-xl focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white/80 border border-indigo/10 rounded-3xl p-6 md:p-8 shadow-sm space-y-5 text-left">
              <div>
                <h3 className="text-base font-serif font-black text-indigo">Pricing & Status</h3>
                <p className="text-charcoal/45 text-[10px] font-semibold mt-0.5">
                  Listed pricing estimations and listing status.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <FormField label="Price (₹)" required>
                    <TextInput
                      type="number"
                      value={form.price}
                      onChange={(e) => set("price", e.target.value)}
                    />
                  </FormField>
                  {form.price ? (
                    <p className="text-[10px] text-indigo font-bold bg-indigo/5 border border-indigo/10 px-3 py-1 rounded-lg w-fit">
                      {new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                        maximumFractionDigits: 0,
                      }).format(parseInt(form.price))}
                    </p>
                  ) : null}
                </div>

                <FormField label="Status">
                  <CustomSelect
                    options={STATUSES}
                    value={form.status}
                    onChange={(val) => set("status", val as Property["status"])}
                    buttonClassName={selectBtnClass}
                  />
                </FormField>

                <FormField label="Monthly Maintenance (₹)">
                  <TextInput
                    type="number"
                    value={form.maintenance}
                    onChange={(e) => set("maintenance", e.target.value)}
                    placeholder="Optional — shown on profile"
                  />
                </FormField>

                {form.purpose === "rent" || form.purpose === "lease" ? (
                  <FormField label="Security Deposit (₹)">
                    <TextInput
                      type="number"
                      value={form.securityDeposit}
                      onChange={(e) => set("securityDeposit", e.target.value)}
                      placeholder="Optional — shown on profile"
                    />
                  </FormField>
                ) : (
                  <FormField label="Stamp Duty & Registration (₹)">
                    <TextInput
                      type="number"
                      value={form.registrationFees}
                      onChange={(e) => set("registrationFees", e.target.value)}
                      placeholder="Optional — shown on profile"
                    />
                  </FormField>
                )}

                {form.purpose !== "rent" && form.purpose !== "lease" ? (
                  <FormField label="GST / Taxes (₹)">
                    <TextInput
                      type="number"
                      value={form.gst}
                      onChange={(e) => set("gst", e.target.value)}
                      placeholder="Optional — shown on profile"
                    />
                  </FormField>
                ) : null}
              </div>
            </div>

            <div className="bg-white/80 border border-indigo/10 rounded-3xl p-6 md:p-8 shadow-sm space-y-5 text-left">
              <div>
                <h3 className="text-base font-serif font-black text-indigo">Amenities</h3>
                <p className="text-charcoal/45 text-[10px] font-semibold mt-0.5">
                  Toggle facilities and properties amenities.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {amenityOptions.map((a) => {
                  const selected = form.amenities.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAmenity(a)}
                      className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer text-left select-none ${
                        selected
                          ? "bg-indigo text-white border-indigo shadow-md shadow-indigo/15 scale-[1.01]"
                          : "bg-white border-sand hover:border-indigo/30 text-charcoal/70"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full flex items-center justify-center border transition-all ${
                          selected
                            ? "bg-white text-indigo border-white"
                            : "border-sand bg-sand/10 text-transparent"
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                      </div>
                      <span>{a}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white/80 border border-indigo/10 rounded-3xl p-6 md:p-8 shadow-sm space-y-5 text-left lg:col-span-12">
              <MediaSeoStep
                form={form}
                set={set}
                fileInputRef={fileInputRef}
                uploading={uploading}
                uploadError={uploadError}
                newImageUrl={newImageUrl}
                setNewImageUrl={setNewImageUrl}
                handleFileUpload={handleFileUpload}
                addImageUrl={addImageUrl}
                removeImage={removeImage}
                moveImage={moveImage}
                setCoverImage={setCoverImage}
                reorderImages={reorderImages}
              />
            </div>

            <div className="flex justify-between items-center bg-white/60 border border-indigo/10 rounded-3xl p-5 shadow-sm lg:col-span-12">
              <Button variant="ghost" size="sm" onClick={() => router.back()}>
                Cancel
              </Button>

              <div className="flex flex-col items-end gap-1.5">
                {!publishReady && form.status !== "Draft" ? (
                  <p className="max-w-sm text-right text-[10px] font-semibold text-terracotta">
                    {listingPublishAccuracyErrors(toSubmitData(form, form.status))[0] ??
                      "Complete Property Profile fields before saving."}
                  </p>
                ) : null}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleEditSave()}
                  disabled={(form.status !== "Draft" && !publishReady) || saving}
                >
                  <Save className="w-4 h-4" /> Save Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {previewModal}
    </div>
  );
}
