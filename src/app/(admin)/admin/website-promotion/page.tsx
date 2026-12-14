import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";

/** Promotions moved into Catalog → Subscription (Services lane). */
export default function AdminWebsitePromotionRedirectPage() {
  redirect(`${ROUTES.adminSubscription}?lane=services`);
}