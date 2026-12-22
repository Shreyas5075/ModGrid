import { NextResponse } from "next/server";
import { z } from "zod";
import { submitVerifiedReview, listApprovedReviews } from "@/lib/trust/store";
import { getClientIp, getRateLimiter } from "@/lib/security/rate-limiter";

const reviewSchema = z.object({
  product_id: z.string().min(1),
  product_slug: z.string().min(1),
  order_number: z.string().min(4),
  email: z.string().email(),
  author_name: z.string().trim().min(2).max(60),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(100),
  body: z.string().trim().min(10).max(1000),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("product_id") ?? "";
  return NextResponse.json({ reviews: listApprovedReviews(productId) });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await getRateLimiter().check(`review:${ip}`, 5, 3600_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many submissions." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Check review fields." }, { status: 400 });
  }
  try {
    const review = submitVerifiedReview({
      productId: parsed.data.product_id,
      productSlug: parsed.data.product_slug,
      orderNumber: parsed.data.order_number,
      email: parsed.data.email,
      authorName: parsed.data.author_name,
      rating: parsed.data.rating,
      title: parsed.data.title,
      body: parsed.data.body,
    });
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not submit review." },
      { status: 403 },
    );
  }
}
