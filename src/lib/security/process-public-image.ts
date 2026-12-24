import "server-only";
import sharp from "sharp";
import type { AllowedImageMime } from "@/lib/security/image-magic";

export const PROPERTY_IMAGE_MAX_EDGE = 2048;
export const CITY_COVER_MAX_EDGE = 2048;
export const AVATAR_MAX_EDGE = 1024;

export type ProcessedPublicImage = {
  buffer: Buffer;
  mime: AllowedImageMime;
};

/**
 * Re-encodes a verified image so public storage never keeps the original bytes.
 * Strips EXIF/GPS, applies orientation, and caps the long edge.
 */
export async function processPublicImage(
  bytes: Buffer,
  maxEdge: number
): Promise<ProcessedPublicImage> {
  const pipeline = sharp(bytes, { failOn: "none", animated: false })
    .rotate()
    .resize(maxEdge, maxEdge, {
      fit: "inside",
      withoutEnlargement: true,
    });

  const buffer = await pipeline.webp({ quality: 82 }).toBuffer();
  return { buffer, mime: "image/webp" };
}
