import { isServiceDirectoryCategory } from "@/features/dealers";
import type { DirectoryProfile } from "@/types";

/** Resolve the signed-in user's service-directory profile (not dealer). */
export function findMyServiceProfile(
  profiles: DirectoryProfile[],
  userId?: string | null,
  email?: string | null
): DirectoryProfile | undefined {
  const emailNorm = (email || "").trim().toLowerCase();
  return profiles.find((p) => {
    if (!isServiceDirectoryCategory(p.category)) return false;
    if (userId && p.userId === userId) return true;
    if (emailNorm && p.email.toLowerCase() === emailNorm) return true;
    return false;
  });
}
