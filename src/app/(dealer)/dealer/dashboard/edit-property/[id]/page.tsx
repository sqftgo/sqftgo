"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { propertyService } from "@/services";
import { PropertyForm, type PropertyFormSubmitData } from "@/features/properties";
import { isOwnProperty } from "@/lib/ownership";
import { GlobalLoading } from "@/components/ui";
import { DashboardPage } from "@/components/layout/DashboardPage";
import type { Property } from "@/types";

export default function EditPropertyPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const { userEmail, userProfile, updateProperty, addLog } = useApp();
  const [prop, setProp] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setAccessDenied(false);
      try {
        const fetched = await propertyService.getById(id);
        if (cancelled) return;
        if (!fetched || !isOwnProperty(fetched, userProfile?.id, userEmail)) {
          setAccessDenied(true);
          setProp(null);
        } else {
          setProp(fetched);
        }
      } catch {
        if (!cancelled) setAccessDenied(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, userProfile?.id, userEmail]);

  if (loading) {
    return <GlobalLoading label="Loading property…" />;
  }

  if (accessDenied || !prop) {
    return (
      <DashboardPage maxWidth="2xl" className="flex min-h-[50vh] flex-col items-center justify-center text-center">
        <div className="w-full max-w-sm rounded-3xl border border-sand bg-white/80 p-8">
          <p className="text-sm font-bold text-charcoal/50">Property not found or access denied.</p>
          <button
            type="button"
            onClick={() => router.back()}
            className="mt-4 w-full cursor-pointer rounded-xl bg-indigo py-2.5 text-xs font-black uppercase tracking-wider text-white"
          >
            ← Go Back
          </button>
        </div>
      </DashboardPage>
    );
  }

  const handleSubmit = async (data: PropertyFormSubmitData) => {
    await updateProperty(prop.id, {
      title: data.title,
      type: data.type,
      purpose: data.purpose,
      description: data.description,
      city: data.city,
      state: data.state,
      country: data.country,
      locality: data.locality,
      formattedAddress: data.formattedAddress,
      placeId: data.placeId,
      latitude: data.latitude,
      longitude: data.longitude,
      pinAdjusted: data.pinAdjusted,
      nearbyHospital: data.nearbyHospital,
      nearbySchool: data.nearbySchool,
      nearbyTransportation: data.nearbyTransportation,
      size: data.size || prop.size,
      bhk: data.bhk,
      bathrooms: data.bathrooms,
      parking: data.parking,
      yearBuilt: data.yearBuilt,
      furnished: data.furnished,
      price: data.price || prop.price,
      priceBreakdown: data.priceBreakdown ?? undefined,
      status: data.status,
      amenities: data.amenities,
      images: data.images,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      reraId: data.reraId,
      reraApproved: data.reraApproved,
    });
    addLog({
      action: "Property Updated",
      performedBy: userEmail,
      role: "Dealer",
      target: data.title,
    });
  };

  return (
    <DashboardPage>
      <PropertyForm mode="edit" initialProperty={prop} onSubmit={handleSubmit} />
    </DashboardPage>
  );
}
