import { NextResponse } from "next/server";
import { z } from "zod";
import { findPublishedVariant, getStoreSettings } from "@/lib/db";
import { computeShippingPaise, isCodEligible, splitInclusiveGst } from "@/lib/pricing/gst";
import { getClientIp, getRateLimiter } from "@/lib/security/rate-limiter";
import { cartItemInputSchema } from "@/lib/validation/schemas";
import type { CartItemResolved } from "@/lib/types";

const resolveSchema = z.object({
  items: z.array(cartItemInputSchema).max(25),
  state: z.string().optional().default("Karnataka"),
  pincode_cod_allowed: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await getRateLimiter().check(`cart-resolve:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cart payload", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const settings = await getStoreSettings();
  const resolved: CartItemResolved[] = [];
  let subtotalPaise = 0;
  let gstTotalPaise = 0;

  for (const item of parsed.data.items) {
    const found = await findPublishedVariant(item.variant_id);
    if (!found) continue;
    const cappedQty = Math.min(item.qty, Math.max(0, found.variant.stock_qty));
    if (cappedQty <= 0) continue;
    const lineTotal = found.variant.price_paise * cappedQty;
    const gst = splitInclusiveGst({
      inclusivePaise: lineTotal,
      gstRate: found.product.gst_rate,
      sellerState: settings.seller_state,
      placeOfSupplyState: parsed.data.state,
    });
    subtotalPaise += lineTotal;
    gstTotalPaise += gst.gst_total_paise;
    resolved.push({
      variant_id: found.variant.id,
      product_id: found.product.id,
      product_slug: found.product.slug,
      product_title: found.product.title,
      variant_label: found.variant.label,
      sku: found.variant.sku,
      finish: found.variant.finish,
      image_url: found.product.images[0]?.storage_path ?? "/images/cat-aero.webp",
      hsn_code: found.product.hsn_code,
      gst_rate: found.product.gst_rate,
      unit_price_paise: found.variant.price_paise,
      mrp_paise: found.variant.mrp_paise,
      stock_qty: found.variant.stock_qty,
      qty: cappedQty,
      line_total_paise: lineTotal,
      legal_status: found.product.legal_status,
      legal_status_verified_at: found.product.legal_status_verified_at,
    });
  }

  const shippingPaise = computeShippingPaise({
    subtotalPaise,
    freeShippingThresholdPaise: settings.free_shipping_threshold_paise,
    flatShippingPaise: settings.flat_shipping_paise,
  });
  const grandTotalPaise = subtotalPaise + shippingPaise;
  const codCheck = isCodEligible({
    codEnabled: settings.cod_enabled,
    codMaxOrderPaise: settings.cod_max_order_paise,
    pincodeCodAllowed: parsed.data.pincode_cod_allowed,
    grandTotalPaise,
  });

  return NextResponse.json({
    items: resolved,
    subtotal_paise: subtotalPaise,
    gst_total_paise: gstTotalPaise,
    shipping_paise: shippingPaise,
    grand_total_paise: grandTotalPaise,
    free_shipping_threshold_paise: settings.free_shipping_threshold_paise,
    cod_max_order_paise: settings.cod_max_order_paise,
    cod_eligible: codCheck.eligible,
    cod_reason: codCheck.reason ?? null,
  });
}
