import { NextResponse } from "next/server";
import { createAiPreviewJob, deleteAiPreviewById } from "@/lib/ai-preview/service";
import { MAX_IMAGE_BYTES, detectImageMime } from "@/lib/security/upload";
import { getClientIp, getRateLimiter } from "@/lib/security/rate-limiter";

export async function POST(request: Request) {
  if (process.env.FEATURE_AI_PREVIEW !== "true") {
    return NextResponse.json(
      { error: "AI Preview is feature-flagged off." },
      { status: 404 },
    );
  }

  const ip = getClientIp(request);
  const rl = await getRateLimiter().check(`ai-preview:${ip}`, 5, 24 * 3600_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Daily AI preview limit reached (5/day)." }, { status: 429 });
  }

  const fd = await request.formData().catch(() => null);
  const file = fd?.get("file");
  const consent = fd?.get("consent") === "true";
  const productSlug = String(fd?.get("product_slug") ?? "");

  if (!consent) return NextResponse.json({ error: "Consent checkbox required." }, { status: 400 });
  if (!(file instanceof File) || file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Upload a JPEG/PNG/WebP under 5 MB." }, { status: 400 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  if (!detectImageMime(buf)) {
    return NextResponse.json({ error: "Unsupported image format." }, { status: 400 });
  }

  try {
    const job = await createAiPreviewJob({
      rawImageBuffer: buf,
      productSlug,
      consent: true,
    });
    return NextResponse.json({
      id: job.id,
      preview_url: `/api/uploads/${job.output_filename}`,
      provider: job.provider,
      watermark: "AI preview, indicative only",
      expires_at: job.expires_at,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Preview unavailable." },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Preview id required" }, { status: 400 });
  const ok = deleteAiPreviewById(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
