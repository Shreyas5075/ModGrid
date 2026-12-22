import { NextResponse } from "next/server";
import { findPublishedVariant, getStoreSettings } from "@/lib/db";
import { computeShippingPaise, isCodEligible } from "@/lib/pricing/gst";
import { getCourierProvider } from "@/lib/providers/courier";
import { sendCodOtp } from "@/lib/providers/otp";
import { getRateLimiter } from "@/lib/security/rate-limiter";
import { codOtpRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = codOtpRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check address & cart items", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const rl = await getRateLimiter().check(`cod-otp:${parsed.data.address.phone}`, 3, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many OTP requests for this phone. Wait 10 minutes." }, { status: 429 });
  }

  const pin = await getCourierProvider().checkPincode(parsed.data.address.pincode);
  if (!pin.serviceable) {
    return NextResponse.json({ error: "Pincode is not serviceable." }, { status: 400 });
  }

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

  const result = await sendCodOtp(parsed.data.address.phone);
  return NextResponse.json({
    ok: true,
    challenge_id: result.challenge_id,
    provider: result.provider,
    message: "Verification code sent (stub provider).",
    ...(result.dev_hint_otp ? { dev_hint_otp: result.dev_hint_otp } : {}),
  });
}
