import { NextResponse } from "next/server";
import { createOrder, findPublishedVariant, getStoreSettings } from "@/lib/db";
import { computeShippingPaise, isCodEligible } from "@/lib/pricing/gst";
import { getCourierProvider } from "@/lib/providers/courier";
import { sendNotificationStub, verifyCodOtp } from "@/lib/providers/otp";
import { getRateLimiter } from "@/lib/security/rate-limiter";
import { codConfirmSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = codConfirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid OTP confirmation details", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const rl = await getRateLimiter().check(`cod-confirm:${parsed.data.address.phone}`, 5, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many confirmation attempts." }, { status: 429 });
  }

  const ok = verifyCodOtp(
    parsed.data.otp_challenge_id,
    parsed.data.address.phone,
    parsed.data.otp_code,
  );
  if (!ok) {
    return NextResponse.json({ error: "Incorrect or expired OTP code." }, { status: 400 });
  }

  const pin = await getCourierProvider().checkPincode(parsed.data.address.pincode);
  const settings = await getStoreSettings();
  let subtotal = 0;
  for (const item of parsed.data.items) {
    const found = await findPublishedVariant(item.variant_id);
    if (!found || found.variant.stock_qty < item.qty) {
      return NextResponse.json({ error: "One or more cart items are out of stock." }, { status: 400 });
    }
    subtotal += found.variant.price_paise * item.qty;
  }

  const shipping = computeShippingPaise({
    subtotalPaise: subtotal,
    freeShippingThresholdPaise: settings.free_shipping_threshold_paise,
    flatShippingPaise: settings.flat_shipping_paise,
  });

  const eligible = isCodEligible({
    codEnabled: settings.cod_enabled,
    codMaxOrderPaise: settings.cod_max_order_paise,
    pincodeCodAllowed: pin.cod_allowed,
    grandTotalPaise: subtotal + shipping,
  });
  if (!eligible.eligible) {
    return NextResponse.json({ error: eligible.reason ?? "COD not eligible" }, { status: 400 });
  }

  const { order, guest_token } = await createOrder({
    items: parsed.data.items,
    address: parsed.data.address,
    payment_method: "cod",
    cod_otp_verified: true,
  });

  await sendNotificationStub({
    channel: "whatsapp",
    to: order.guest_phone,
    template: "cod_order_confirmed",
    vars: { order_number: order.order_number },
  });

  return NextResponse.json({
    ok: true,
    order_number: order.order_number,
    redirect_url: `/orders/${encodeURIComponent(order.order_number)}?token=${encodeURIComponent(guest_token)}`,
  });
}
