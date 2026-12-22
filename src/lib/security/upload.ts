import crypto from "node:crypto";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

export function detectImageMime(buffer: Buffer): AllowedImageMime | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function extensionForMime(mime: AllowedImageMime): string {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  return "webp";
}

export function generateSafeImageFilename(mime: AllowedImageMime): string {
  return `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${extensionForMime(mime)}`;
}
