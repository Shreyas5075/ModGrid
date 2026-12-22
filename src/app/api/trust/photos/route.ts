import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { NextResponse } from "next/server";
import {
  deleteInstalledPhoto,
  listApprovedPhotos,
  submitInstalledPhoto,
} from "@/lib/trust/store";
import {
  MAX_IMAGE_BYTES,
  detectImageMime,
  generateSafeImageFilename,
} from "@/lib/security/upload";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("product_id") ?? "";
  return NextResponse.json({ photos: listApprovedPhotos(productId) });
}

export async function POST(request: Request) {
  const fd = await request.formData().catch(() => null);
  if (!fd) return NextResponse.json({ error: "Multipart form required" }, { status: 400 });

  const file = fd.get("file");
  const consent = fd.get("consent") === "true";
  const productId = String(fd.get("product_id") ?? "");
  const productSlug = String(fd.get("product_slug") ?? "");
  const vehicleLabel = String(fd.get("vehicle_label") ?? "").slice(0, 80);
  const caption = String(fd.get("caption") ?? "").slice(0, 200);
  const email = String(fd.get("email") ?? "customer@demo");

  if (!consent) {
    return NextResponse.json({ error: "Consent checkbox is required." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Provide an image ≤ 5 MB." }, { status: 400 });
  }

  const rawBuf = Buffer.from(await file.arrayBuffer());
  if (!detectImageMime(rawBuf)) {
    return NextResponse.json({ error: "Only JPEG, PNG, or WebP allowed." }, { status: 400 });
  }

  const clean = await sharp(rawBuf)
    .rotate()
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  const filename = generateSafeImageFilename("image/webp");
  const dir = path.join(process.cwd(), ".local-data", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, filename), clean);

  const admin = await getAuthenticatedAdmin();
  const record = submitInstalledPhoto({
    productId,
    productSlug,
    vehicleLabel,
    storagePath: `/api/uploads/${filename}`,
    caption,
    uploaderEmail: email,
    consent: true,
    autoApprove: Boolean(admin),
  });

  return NextResponse.json({ photo: record }, { status: 201 });
}

export async function DELETE(request: Request) {
  const admin = await getAuthenticatedAdmin();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  if (!admin && !id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const removed = deleteInstalledPhoto(id);
  if (!removed) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  if (removed.storage_path.startsWith("/api/uploads/")) {
    const fileName = removed.storage_path.replace("/api/uploads/", "");
    const target = path.join(process.cwd(), ".local-data", "uploads", fileName);
    if (fs.existsSync(target)) fs.unlinkSync(target);
  }
  return NextResponse.json({ ok: true });
}
