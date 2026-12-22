import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrderByNumber } from "@/lib/db";
import { verifyGuestOrderToken } from "@/lib/security/tokens";
import { createInstallBooking, getBookingByOrderNumber } from "@/lib/workshops/store";

const createBookingSchema = z.object({
  order_number: z.string().min(4),
  guest_token: z.string().min(10),
  workshop_id: z.string().min(2),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  window_label: z.string().min(4).max(30),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid booking details" }, { status: 400 });
  }

  const order = await getOrderByNumber(parsed.data.order_number);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (!verifyGuestOrderToken(order.order_number, parsed.data.guest_token, order.guest_token_hash)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const existing = getBookingByOrderNumber(order.order_number);
  if (existing) {
    return NextResponse.json({ booking: existing, duplicate: true });
  }

  try {
    const booking = createInstallBooking({
      orderNumber: order.order_number,
      workshopId: parsed.data.workshop_id,
      scheduledDate: parsed.data.scheduled_date,
      windowLabel: parsed.data.window_label,
      placeOfSupplyState: order.place_of_supply_state,
    });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not book slot" },
      { status: 409 },
    );
  }
}
