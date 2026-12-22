"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, MapPin, ShoppingBag, Truck, Info } from "lucide-react";
import type { ProductWithDetails } from "@/lib/types";
import { discountPercent, formatINR, cn } from "@/lib/utils";
import { useCart } from "@/components/store/cart-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PincodeCheckResponse {
  serviceable: boolean;
  city?: string;
  state?: string;
  cod_allowed: boolean;
  eta_days_min?: number;
  eta_days_max?: number;
  local_install_hub: boolean;
  error?: string;
}

export function ProductDetailClient({ product }: { product: ProductWithDetails }) {
  const { addItem } = useCart();
  const [selectedId, setSelectedId] = useState(product.variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const [pincode, setPincode] = useState("576104");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<PincodeCheckResponse | null>(null);

  const variant = product.variants.find((v) => v.id === selectedId) ?? product.variants[0];
  if (!variant) return null;

  const off = discountPercent(variant.mrp_paise, variant.price_paise);

  function handleAddToCart() {
    if (!variant || variant.stock_qty <= 0) return;
    addItem(variant.id, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  async function handleCheckPincode(e: React.FormEvent) {
    e.preventDefault();
    setPinLoading(true);
    setPinResult(null);
    try {
      const res = await fetch(`/api/pincodes/check?pincode=${encodeURIComponent(pincode.trim())}`);
      const data = (await res.json()) as PincodeCheckResponse;
      setPinResult(data);
    } catch {
      setPinResult({ serviceable: false, cod_allowed: false, local_install_hub: false, error: "Could not check pincode." });
    } finally {
      setPinLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Price Block */}
      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-display text-3xl font-bold tabular-nums text-[var(--color-text-primary)]">
            {formatINR(variant.price_paise)}
          </span>
          {variant.mrp_paise > variant.price_paise && (
            <span className="text-base tabular-nums text-[var(--color-text-muted)] line-through">
              MRP {formatINR(variant.mrp_paise)}
            </span>
          )}
          {off > 0 && (
            <span className="rounded-md bg-[var(--color-accent)]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-accent)]">
              Save {off}%
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
          Inclusive of <strong className="text-[var(--color-text-secondary)]">{product.gst_rate}% GST</strong> · HSN{" "}
          <span className="font-mono text-[var(--color-text-secondary)]">{product.hsn_code}</span> · SKU{" "}
          <span className="font-mono text-[var(--color-text-secondary)]">{variant.sku}</span>
        </p>
      </div>

      {/* Variant Selector */}
      {product.variants.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
            Finish / Variant: <span className="text-[var(--color-text-primary)]">{variant.colour_name}</span>
          </p>
          <div className="flex flex-wrap gap-2.5">
            {product.variants.map((v) => {
              const active = v.id === variant.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedId(v.id)}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-2.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-text-primary)]"
                      : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]",
                  )}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/25"
                    style={{ backgroundColor: v.colour_hex }}
                    aria-hidden="true"
                  />
                  <span>{v.label}</span>
                  <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
                    {formatINR(v.price_paise)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity & CTA */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)]">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="h-12 w-11 text-lg font-semibold text-[var(--color-text-primary)] cursor-pointer hover:bg-[var(--color-bg-elevated)]"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(Math.min(10, variant.stock_qty), q + 1))}
            className="h-12 w-11 text-lg font-semibold text-[var(--color-text-primary)] cursor-pointer hover:bg-[var(--color-bg-elevated)]"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>

        <Button
          size="lg"
          disabled={variant.stock_qty <= 0}
          onClick={handleAddToCart}
          className="flex-1 min-w-[160px]"
          data-testid="add-to-cart-btn"
        >
          {variant.stock_qty <= 0 ? (
            "Out of stock"
          ) : added ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Added to cart
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Add to cart
            </>
          )}
        </Button>

        {added && (
          <Button asChild variant="secondary" size="lg">
            <Link href="/cart">Go to cart →</Link>
          </Button>
        )}
      </div>

      <p className="text-xs text-[var(--color-text-muted)]">
        Stock: <strong className="text-[var(--color-text-secondary)] tabular-nums">{variant.stock_qty} units</strong> ready to dispatch ·{" "}
        {product.install_required ? "Professional bay installation recommended." : "DIY-friendly bolt-on / plug-and-play."}
      </p>

      {/* Pincode Check */}
      <form
        onSubmit={handleCheckPincode}
        className="space-y-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4"
      >
        <label
          htmlFor="pdp-pincode"
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]"
        >
          <Truck className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
          Check delivery &amp; COD
        </label>
        <div className="flex gap-2">
          <Input
            id="pdp-pincode"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            placeholder="e.g. 576104 (Manipal)"
            maxLength={6}
            inputMode="numeric"
            className="font-mono"
          />
          <Button type="submit" variant="secondary" disabled={pinLoading}>
            {pinLoading ? "Checking…" : "Check"}
          </Button>
        </div>

        {pinResult && (
          <div className="rounded-lg bg-[var(--color-bg-base)] p-3 text-xs">
            {pinResult.error ? (
              <p className="text-[var(--color-legal-offroad)]">{pinResult.error}</p>
            ) : !pinResult.serviceable ? (
              <p className="text-[var(--color-legal-offroad)]">Sorry, this pincode is not serviceable yet.</p>
            ) : (
              <div className="space-y-1 text-[var(--color-text-secondary)]">
                <p className="font-semibold text-[var(--color-legal-ok)]">
                  Deliverable to {pinResult.city}, {pinResult.state} in {pinResult.eta_days_min}–{pinResult.eta_days_max} days
                </p>
                <p>COD: {pinResult.cod_allowed ? "Available (up to ₹4,999 with OTP)" : "Prepaid only for this pincode"}</p>
                {pinResult.local_install_hub && (
                  <p className="inline-flex items-center gap-1 text-[var(--color-accent)]">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    Eligible for bundled installation bay booking at checkout
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Fitment Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] p-4 text-xs text-[var(--color-text-muted)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
        <p>
          <strong className="text-[var(--color-text-secondary)]">Need help checking fitment?</strong>{" "}
          Pick your exact car model, generation &amp; year in{" "}
          <strong className="text-[var(--color-text-primary)]">My Garage</strong> above, or tap WhatsApp for quick coastal-corridor support.
        </p>
      </div>
    </div>
  );
}
