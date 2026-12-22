import { NextResponse } from "next/server";
import { pincodeSchema } from "@/lib/validation/schemas";
import { getCourierProvider } from "@/lib/providers/courier";
import { getClientIp, getRateLimiter } from "@/lib/security/rate-limiter";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = await getRateLimiter().check(`pincode:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please retry shortly." }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("pincode")?.trim() ?? "";
  const parsed = pincodeSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid pincode" },
      { status: 400 },
    );
  }

  const result = await getCourierProvider().checkPincode(parsed.data);
  return NextResponse.json(result);
}
