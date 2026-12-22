import { NextResponse } from "next/server";
import { markOrderPaid } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { verifyRazorpayWebhookSignature } from "@/lib/security/tokens";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const sig = request.headers.get("x-razorpay-signature") ?? "";
  const env = getServerEnv();

  if (!verifyRazorpayWebhookSignature({
    rawBody,
    signatureHeader: sig,
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET,
  })) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          notes?: { order_number?: string };
        };
      };
    };
  };

  const eventId = request.headers.get("x-razorpay-event-id") ?? payload.payload?.payment?.entity?.id ?? "";
  const orderNumber = payload.payload?.payment?.entity?.notes?.order_number;
  const paymentId = payload.payload?.payment?.entity?.id;

  if (payload.event === "payment.captured" && orderNumber && paymentId && eventId) {
    await markOrderPaid({
      orderNumber,
      razorpayPaymentId: paymentId,
      eventId,
      eventType: payload.event,
    });
  }

  return NextResponse.json({ received: true });
}
