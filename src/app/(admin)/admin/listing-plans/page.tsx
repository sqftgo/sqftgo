import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";

/** Listing packs moved into Catalog → Subscription (Dealers lane). */
export default function AdminListingPlansRedirectPage() {
  redirect(`${ROUTES.adminSubscription}?lane=dealers`);
}