import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { getOrderByNumber, getStoreSettings } from "@/lib/db";
import { generateGstInvoicePdf } from "@/lib/invoices/gst-pdf";
import { getBookingByOrderNumber } from "@/lib/workshops/store";
import { getClientIp, getRateLimiter } from "@/lib/security/rate-limiter";
import { verifyGuestOrderToken } from "@/lib/security/tokens";

export async function GET(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const ip = getClientIp(request);
  const rl = await getRateLimiter().check(`invoice:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many invoice downloads" }, { status: 429 });
  }

  const { orderNumber } = await context.params;
  const order = await getOrderByNumber(orderNumber);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") ?? "";
  const admin = await getAuthenticatedAdmin();
  const tokenOk = verifyGuestOrderToken(order.order_number, token, order.guest_token_hash);

  if (!admin && !tokenOk) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const settings = await getStoreSettings();
  const booking = getBookingByOrderNumber(order.order_number);
  const pdfBytes = await generateGstInvoicePdf(order, settings, booking);

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${order.order_number}-GST-Invoice.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
