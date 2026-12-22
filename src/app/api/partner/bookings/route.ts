import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { listBookings, updateBookingStatus } from "@/lib/workshops/store";

const patchBookingSchema = z.object({
  status: z.enum(["pending", "assigned", "accepted", "in_progress", "completed", "cancelled"]),
  notes: z.string().max(240).optional(),
});

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ bookings: listBookings() });
}

export async function PATCH(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  const body = await request.json().catch(() => null);
  const parsed = patchBookingSchema.safeParse(body);
  if (!id || !parsed.success) {
    return NextResponse.json({ error: "Invalid booking status update" }, { status: 400 });
  }

  try {
    const updated = updateBookingStatus({
      bookingId: id,
      toStatus: parsed.data.status,
      notes: parsed.data.notes,
    });
    return NextResponse.json({ booking: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update booking" },
      { status: 400 },
    );
  }
}
