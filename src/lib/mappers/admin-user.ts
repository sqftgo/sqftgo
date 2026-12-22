import type { AdminUser } from "@/types";
import type { BuyerContactWalletRow, ProfileRow } from "@/types/database";

export function mapAdminUser(
  row: ProfileRow,
  wallet?: BuyerContactWalletRow | null
): AdminUser {
  const freeLimit = wallet?.free_limit ?? 3;
  const bonus = wallet?.bonus_credits ?? 0;
  const used = wallet?.used_credits ?? 0;
  const remaining = Math.max(0, freeLimit + bonus - used);

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    joinedDate: row.created_at.split("T")[0] ?? row.created_at,
    inquiriesCount: 0,
    listingStatus: row.listing_status,
    listingVerifiedAt: row.listing_verified_at,
    listingSlotsPurchased: row.listing_slots_purchased ?? 0,
    contactCreditsFreeLimit: freeLimit,
    contactCreditsBonus: bonus,
    contactCreditsUsed: used,
    contactCreditsRemaining: remaining,
  };
}
