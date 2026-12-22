import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  MAX_IMAGE_BYTES,
  detectImageMime,
  generateSafeImageFilename,
} from "@/lib/security/upload";

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Image must be between 1 byte and 5 MB." }, { status: 400 });
  }

  const rawBuf = Buffer.from(await file.arrayBuffer());
  const detectedMime = detectImageMime(rawBuf);
  if (!detectedMime) {
    return NextResponse.json(
      { error: "Only valid JPEG, PNG, or WebP images are allowed." },
      { status: 400 },
    );
  }

  // Strip EXIF metadata and normalize to optimized WebP
  const cleanWebp = await sharp(rawBuf)
    .rotate()
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  const filename = generateSafeImageFilename("image/webp");

  if (isSupabaseConfigured()) {
    const sb = createSupabaseAdminClient();
    const storageKey = `products/${filename}`;
    const { error } = await sb.storage
      .from("product-images")
      .upload(storageKey, cleanWebp, { contentType: "image/webp", upsert: false });
    if (error) {
      return NextResponse.json({ error: "Storage upload failed." }, { status: 500 });
    }
    const { data } = sb.storage.from("product-images").getPublicUrl(storageKey);
    return NextResponse.json({ url: data.publicUrl, filename });
  }

  const uploadDir = path.join(process.cwd(), ".local-data", "uploads");
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, filename), cleanWebp);

  return NextResponse.json({
    url: `/api/uploads/${filename}`,
    filename,
  });
}
