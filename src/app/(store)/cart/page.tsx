"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2, ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import type { CartItemResolved } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ResolvedCartResponse {
  items: CartItemResolved[];
  subtotal_paise: number;
  gst_total_paise: number;
  shipping_paise: number;
  grand_total_paise: number;
  free_shipping_threshold_paise: number;
}

export default function CartPage() {
  const { items, setItemQty, removeItem, hydrated } = useCart();
  const [resolved, setResolved] = useState<ResolvedCartResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState<string>("");

  const itemsKey = JSON.stringify(items);

  useEffect(() => {
    if (!hydrated || items.length === 0) return;
    let cancelled = false;
    fetch("/api/cart/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    })
      .then((r) => r.json())
      .then((data: ResolvedCartResponse) => {
        if (!cancelled) {
          setResolved(data);
          setLoadedKey(itemsKey);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolved(null);
          setLoadedKey(itemsKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [items, itemsKey, hydrated]);

  const loading = hydrated && items.length > 0 && loadedKey !== itemsKey;
  const effectiveResolved: ResolvedCartResponse | null =
    items.length === 0
      ? {
          items: [],
          subtotal_paise: 0,
          gst_total_paise: 0,
          shipping_paise: 0,
          grand_total_paise: 0,
          free_shipping_threshold_paise: 199900,
        }
      : resolved;

  if (!hydrated || loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <p className="text-sm text-[var(--color-text-muted)]">Loading cart…</p>
      </div>
    );
  }

  if (!effectiveResolved || effectiveResolved.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-text-muted)]">
          <ShoppingBag className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="font-display text-2xl font-bold text-[var(--color-text-primary)]">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-muted)]">
          Pick road-legal upgrades and custom-fit accessories to get started.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/shop">Browse catalog</Link>
        </Button>
      </div>
    );
  }

  const remainingForFree = Math.max(
    0,
    effectiveResolved.free_shipping_threshold_paise - effectiveResolved.subtotal_paise,
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-display text-3xl font-bold text-[var(--color-text-primary)]">
        Your Cart
      </h1>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {effectiveResolved.items.map((item) => (
            <div
              key={item.variant_id}
              className="flex gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4"
            >
              <Link
                href={`/products/${item.product_slug}`}
                className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg bg-[#101214]"
              >
                <Image
                  src={item.image_url}
                  alt={item.product_title}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </Link>

              <div className="flex flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/products/${item.product_slug}`}
                      className="font-display text-sm font-semibold text-[var(--color-text-primary)] hover:underline sm:text-base"
                    >
                      {item.product_title}
                    </Link>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {item.variant_label} · SKU <span className="font-mono">{item.sku}</span> · HSN{" "}
                      <span className="font-mono">{item.hsn_code}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variant_id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-bg-elevated)] hover:text-[var(--color-legal-offroad)] cursor-pointer"
                    aria-label={`Remove ${item.product_title}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-base)]">
                    <button
                      type="button"
                      onClick={() => setItemQty(item.variant_id, item.qty - 1)}
                      className="h-9 w-9 text-sm font-semibold cursor-pointer hover:bg-[var(--color-bg-elevated)]"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-mono text-xs tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setItemQty(item.variant_id, Math.min(item.stock_qty, item.qty + 1))
                      }
                      className="h-9 w-9 text-sm font-semibold cursor-pointer hover:bg-[var(--color-bg-elevated)]"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="font-display text-base font-bold tabular-nums text-[var(--color-text-primary)]">
                      {formatINR(item.line_total_paise)}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                      Incl. {item.gst_rate}% GST
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
              Order Summary
            </h2>

            {remainingForFree > 0 ? (
              <p className="rounded-lg bg-[var(--color-bg-base)] px-3 py-2 text-xs text-[var(--color-text-secondary)]">
                Add <strong>{formatINR(remainingForFree)}</strong> more for free shipping.
              </p>
            ) : (
              <p className="rounded-lg bg-[var(--color-legal-ok-bg)] px-3 py-2 text-xs font-medium text-[var(--color-legal-ok)]">
                You unlocked free shipping!
              </p>
            )}

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <dt>Subtotal (incl. GST)</dt>
                <dd className="font-mono tabular-nums">{formatINR(effectiveResolved.subtotal_paise)}</dd>
              </div>
              <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
                <dt>GST included in items</dt>
                <dd className="font-mono tabular-nums">{formatINR(effectiveResolved.gst_total_paise, { showDecimals: true })}</dd>
              </div>
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <dt>Shipping</dt>
                <dd className="font-mono tabular-nums">
                  {effectiveResolved.shipping_paise === 0 ? "FREE" : formatINR(effectiveResolved.shipping_paise)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[var(--color-border-subtle)] pt-3 font-display text-lg font-bold text-[var(--color-text-primary)]">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatINR(effectiveResolved.grand_total_paise)}</dd>
              </div>
            </dl>

            <Button asChild size="lg" className="w-full" data-testid="proceed-checkout-btn">
              <Link href="/checkout">
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
