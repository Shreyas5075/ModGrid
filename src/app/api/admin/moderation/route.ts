import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { listModerationQueue, moderateItem } from "@/lib/trust/store";

const patchSchema = z.object({
  type: z.enum(["photo", "review"]),
  id: z.string().min(1),
  status: z.enum(["approved", "rejected", "pending"]),
});

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(listModerationQueue());
}

export async function PATCH(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  try {
    const updated = moderateItem(parsed.data);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Moderation failed" },
      { status: 404 },
    );
  }
}
