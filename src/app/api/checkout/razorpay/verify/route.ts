import { NextResponse } from "next/server";
import { getOrderByNumber, markOrderPaid } from "@/lib/db";
import { getServerEnv, isLiveRazorpayConfigured } from "@/lib/env";
import { sendNotificationStub } from "@/lib/providers/otp";
import { getClientIp, getRateLimiter } from "@/lib/security/rate-limiter";
import { verifyGuestOrderToken, verifyRazorpaySignature } from "@/lib/security/tokens";
import { razorpayVerifySchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await getRateLimiter().check(`rzp-verify:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = razorpayVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification payload" }, { status: 400 });
  }

  const order = await getOrderByNumber(parsed.data.order_number);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (!verifyGuestOrderToken(order.order_number, parsed.data.guest_token, order.guest_token_hash)) {
    return NextResponse.json({ error: "Unauthorized order token" }, { status: 403 });
  }

  const env = getServerEnv();
  const secret = isLiveRazorpayConfigured()
    ? env.RAZORPAY_KEY_SECRET
    : env.RAZORPAY_KEY_SECRET || "mock-local-rzp-secret";

  const sigOk = verifyRazorpaySignature({
    razorpayOrderId: parsed.data.razorpay_order_id,
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    signature: parsed.data.razorpay_signature,
    secret,
  });

  if (!sigOk) {
    return NextResponse.json({ error: "Payment signature verification failed" }, { status: 400 });
  }

  const result = await markOrderPaid({
    orderNumber: order.order_number,
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    eventId: `verify_${parsed.data.razorpay_payment_id}`,
    eventType: "payment.captured",
  });

  if (!result.duplicate) {
    await sendNotificationStub({
      channel: "email",
      to: order.guest_email,
      template: "order_confirmed",
      vars: { order_number: order.order_number },
    });
    await sendNotificationStub({
      channel: "whatsapp",
      to: order.guest_phone,
      template: "order_confirmed",
      vars: { order_number: order.order_number },
    });
  }

  return NextResponse.json({
    ok: true,
    duplicate: result.duplicate,
    order_number: result.order.order_number,
    status: result.order.status,
    payment_status: result.order.payment_status,
    redirect_url: `/orders/${encodeURIComponent(result.order.order_number)}?token=${encodeURIComponent(parsed.data.guest_token)}`,
  });
}
