import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { constantTimeEqual } from "@/lib/security/tokens";
import { purgeExpiredAiPreviews } from "@/lib/ai-preview/service";

export async function POST(request: Request) {
  const env = getServerEnv();
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!constantTimeEqual(token, env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const purged = purgeExpiredAiPreviews();
  return NextResponse.json({ ok: true, purged });
}
