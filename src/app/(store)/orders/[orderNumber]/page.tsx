import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Download, ShieldAlert, Clock } from "lucide-react";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { getOrderByNumber } from "@/lib/db";
import { getBookingByOrderNumber } from "@/lib/workshops/store";
import { verifyGuestOrderToken } from "@/lib/security/tokens";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const STEPS = ["placed", "confirmed", "packed", "shipped", "delivered"];

export default async function OrderTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { orderNumber } = await params;
  const { token = "" } = await searchParams;

  const order = await getOrderByNumber(orderNumber);
  if (!order) notFound();

  const admin = await getAuthenticatedAdmin();
  const isTokenValid = verifyGuestOrderToken(order.order_number, token, order.guest_token_hash);

  if (!admin && !isTokenValid) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-[#f59e0b]" aria-hidden="true" />
        <h1 className="font-display text-2xl font-bold">Protected Order Link</h1>
        <p className="mt-2 text-sm text-[var(--color-text-muted)]">
          For customer privacy, guest order tracking requires the unique verification link shown at
          checkout (or admin login).
        </p>
        <Button asChild variant="secondary" className="mt-6">
          <Link href="/shop">Return to store</Link>
        </Button>
      </div>
    );
  }

  const currentIdx = STEPS.indexOf(order.status);
  const invoiceUrl = token
    ? `/api/orders/${encodeURIComponent(order.order_number)}/invoice?token=${encodeURIComponent(token)}`
    : `/api/orders/${encodeURIComponent(order.order_number)}/invoice`;
  const isIntra = order.place_of_supply_state.trim().toLowerCase() === "karnataka";
  const booking = getBookingByOrderNumber(order.order_number);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-legal-ok)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Order {order.status.toUpperCase()} · Payment {order.payment_status.toUpperCase()}
          </p>
          <h1 className="font-display text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
            <span className="font-mono">{order.order_number}</span>
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Invoice: <span className="font-mono text-[var(--color-text-secondary)]">{order.invoice_number ?? "Pending payment"}</span>{" "}
            · Method: <strong className="uppercase">{order.payment_method}</strong> · Place of Supply:{" "}
            {order.place_of_supply_state}
          </p>
        </div>

        <Button asChild variant="primary" data-testid="download-invoice-btn">
          <a href={invoiceUrl}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download GST Invoice (PDF)
          </a>
        </Button>
      </div>

      {/* Linked Workshop Booking (Phase 3) */}
      {booking && (
        <div className="rounded-xl border border-[var(--color-accent)]/35 bg-[var(--color-accent)]/5 p-5 text-xs space-y-1.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-accent)]">
            Bundled Installation Booking · SAC {booking.sac_code}
          </p>
          <p className="font-display text-base font-bold text-[var(--color-text-primary)]">
            {booking.workshop_name}
          </p>
          <p className="text-[var(--color-text-secondary)]">
            Scheduled: <strong>{booking.scheduled_date}</strong> · {booking.window_label} · Status:{" "}
            <strong className="uppercase text-[var(--color-legal-ok)]">{booking.status}</strong>
          </p>
          <p className="text-[var(--color-text-muted)]">
            Installation fee: {formatINR(booking.price_paise)} (shown separately on GST Invoice PDF).
          </p>
        </div>
      )}

      {/* Status Stepper */}
      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
        <h2 className="mb-4 font-display text-sm font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
          Tracking Timeline
        </h2>
        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((step, i) => {
            const done = currentIdx >= i;
            return (
              <div key={step} className="space-y-1.5 text-center">
                <div
                  className={`mx-auto h-2 w-full rounded-full ${
                    done ? "bg-[var(--color-accent)]" : "bg-[var(--color-bg-elevated)]"
                  }`}
                />
                <span
                  className={`block text-[11px] font-medium capitalize ${
                    done ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-muted)]"
                  }`}
                >
                  {step}
                </span>
              </div>
            );
          })}
        </div>

        <ul className="mt-5 space-y-2.5 border-t border-[var(--color-border-subtle)] pt-4">
          {order.events.map((ev) => (
            <li key={ev.id} className="flex items-start gap-2.5 text-xs">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
              <div>
                <p className="font-medium text-[var(--color-text-primary)] capitalize">
                  {ev.to_status} — <span className="font-normal text-[var(--color-text-secondary)]">{ev.note}</span>
                </p>
                <p className="font-mono text-[10px] text-[var(--color-text-muted)]">
                  {new Date(ev.created_at).toLocaleString("en-IN")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Items & GST Breakdown */}
      <div className="overflow-x-auto rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
        <table className="w-full min-w-[580px] text-left text-xs">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3 font-semibold">Item / SKU</th>
              <th className="px-4 py-3 font-semibold">HSN</th>
              <th className="px-4 py-3 font-semibold text-right">Qty</th>
              <th className="px-4 py-3 font-semibold text-right">Taxable</th>
              <th className="px-4 py-3 font-semibold text-right">
                {isIntra ? "CGST + SGST" : "IGST"}
              </th>
              <th className="px-4 py-3 font-semibold text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-[var(--color-text-primary)]">{item.title_snapshot}</p>
                  <p className="font-mono text-[11px] text-[var(--color-text-muted)]">
                    {item.sku_snapshot} · {item.variant_label_snapshot}
                  </p>
                </td>
                <td className="px-4 py-3 font-mono text-[var(--color-text-secondary)]">{item.hsn_code}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{item.qty}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatINR(item.taxable_paise, { showDecimals: true })}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--color-text-muted)]">
                  {isIntra
                    ? `${formatINR(item.cgst_paise + item.sgst_paise, { showDecimals: true })}`
                    : `${formatINR(item.igst_paise, { showDecimals: true })}`}
                </td>
                <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                  {formatINR(item.line_total_paise)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals & Address */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 text-xs space-y-1.5">
          <h2 className="mb-2 font-display text-sm font-semibold text-[var(--color-text-primary)]">
            Shipping To
          </h2>
          <p className="font-semibold text-[var(--color-text-primary)]">{order.shipping_address.recipient_name}</p>
          <p className="text-[var(--color-text-secondary)]">{order.shipping_address.line1}</p>
          {order.shipping_address.line2 && (
            <p className="text-[var(--color-text-secondary)]">{order.shipping_address.line2}</p>
          )}
          <p className="text-[var(--color-text-secondary)]">
            {order.shipping_address.city}, {order.shipping_address.state} —{" "}
            <span className="font-mono">{order.shipping_address.pincode}</span>
          </p>
          <p className="font-mono text-[var(--color-text-muted)]">{order.shipping_address.phone}</p>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 text-sm space-y-2">
          <div className="flex justify-between text-[var(--color-text-secondary)]">
            <span>Items Subtotal</span>
            <span className="font-mono tabular-nums">{formatINR(order.subtotal_paise)}</span>
          </div>
          <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
            <span>GST Included ({isIntra ? "CGST+SGST" : "IGST"})</span>
            <span className="font-mono tabular-nums">{formatINR(order.gst_total_paise, { showDecimals: true })}</span>
          </div>
          <div className="flex justify-between text-[var(--color-text-secondary)]">
            <span>Shipping</span>
            <span className="font-mono tabular-nums">
              {order.shipping_paise === 0 ? "FREE" : formatINR(order.shipping_paise)}
            </span>
          </div>
          <div className="flex justify-between border-t border-[var(--color-border-subtle)] pt-2 font-display text-lg font-bold">
            <span>Grand Total</span>
            <span className="tabular-nums text-[var(--color-accent)]">
              {formatINR(order.grand_total_paise)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
