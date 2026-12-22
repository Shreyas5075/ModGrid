import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { getOrderByNumber, updateOrderStatus } from "@/lib/db";
import {
  ALLOWED_ORDER_TRANSITIONS,
  adminUpdateOrderStatusSchema,
} from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderNumber } = await context.params;
  const order = await getOrderByNumber(orderNumber);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = adminUpdateOrderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status payload" }, { status: 400 });
  }

  const allowed = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
  if (parsed.data.status !== order.status && !allowed.includes(parsed.data.status)) {
    return NextResponse.json(
      { error: `Cannot move order from ${order.status} to ${parsed.data.status}` },
      { status: 400 },
    );
  }

  const updated = await updateOrderStatus({
    orderNumber: order.order_number,
    toStatus: parsed.data.status,
    note: parsed.data.note,
    actorId: admin.id,
  });
  return NextResponse.json({ order: updated });
}
