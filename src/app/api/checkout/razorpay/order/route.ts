import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createOrder } from "@/lib/db";
import { getServerEnv, isLiveRazorpayConfigured } from "@/lib/env";
import { getCourierProvider } from "@/lib/providers/courier";
import { getClientIp, getRateLimiter } from "@/lib/security/rate-limiter";
import { razorpayCreateOrderSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await getRateLimiter().check(`rzp-create:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many checkout attempts. Wait a minute." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = razorpayCreateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fix checkout details", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const pin = await getCourierProvider().checkPincode(parsed.data.address.pincode);
  if (!pin.serviceable) {
    return NextResponse.json({ error: "Sorry, this pincode is not serviceable yet." }, { status: 400 });
  }

  const env = getServerEnv();
  const isMock = !isLiveRazorpayConfigured();
  const provisionalRazorpayOrderId = `order_test_${crypto.randomBytes(8).toString("hex")}`;

  try {
    const { order, guest_token } = await createOrder({
      items: parsed.data.items,
      address: parsed.data.address,
      payment_method: "razorpay",
      razorpay_order_id: provisionalRazorpayOrderId,
    });

    let razorpayOrderId = provisionalRazorpayOrderId;

    if (!isMock) {
      // Real Razorpay Test Mode order creation via REST
      const auth = Buffer.from(`${env.NEXT_PUBLIC_RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: order.grand_total_paise,
          currency: "INR",
          receipt: order.order_number,
        }),
      });
      if (!rzpRes.ok) {
        return NextResponse.json({ error: "Payment gateway order creation failed." }, { status: 502 });
      }
      const rzpJson = (await rzpRes.json()) as { id: string };
      razorpayOrderId = rzpJson.id;
    }

    // Generate deterministic test signature ONLY in mock mode (never in live mode)
    const testSecret = env.RAZORPAY_KEY_SECRET || "mock-local-rzp-secret";
    const mockPaymentId = isMock ? `pay_test_${crypto.randomBytes(8).toString("hex")}` : undefined;
    const mockSignature =
      isMock && mockPaymentId
        ? crypto
            .createHmac("sha256", testSecret)
            .update(`${razorpayOrderId}|${mockPaymentId}`)
            .digest("hex")
        : undefined;

    return NextResponse.json({
      mode: isMock ? "mock_test_mode" : "razorpay_checkout",
      order_number: order.order_number,
      guest_token,
      razorpay_key_id: env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      razorpay_order_id: razorpayOrderId,
      amount_paise: order.grand_total_paise,
      currency: "INR",
      ...(isMock
        ? {
            mock_payment_id: mockPaymentId,
            mock_signature: mockSignature,
          }
        : {}),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create order" },
      { status: 400 },
    );
  }
}
