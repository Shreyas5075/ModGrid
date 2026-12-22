"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { OrderStatus, OrderWithDetails } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import { ALLOWED_ORDER_TRANSITIONS } from "@/lib/validation/schemas";
import { Select } from "@/components/ui/input";

export function AdminOrdersClient({ initialOrders }: { initialOrders: OrderWithDetails[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [error, setError] = useState<string | null>(null);

  async function handleStatusChange(orderNumber: string, newStatus: OrderStatus) {
    setError(null);
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus, note: `Updated to ${newStatus} in Admin.` }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Status update failed.");
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.order_number === orderNumber ? (data.order as OrderWithDetails) : o)),
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Orders ({orders.length})</h1>
        <p className="text-xs text-[var(--color-text-muted)]">
          Manage fulfillment status transitions and download customer GST invoices.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#a81e16]/40 bg-[var(--color-legal-offroad-bg)] p-3 text-xs text-[var(--color-legal-offroad)]">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-12 text-center text-sm text-[var(--color-text-muted)]">
          No orders yet. Complete a test checkout from the storefront to inspect it here.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Order #</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {orders.map((o) => {
                const nextOptions = [o.status, ...(ALLOWED_ORDER_TRANSITIONS[o.status] ?? [])];
                return (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-[var(--color-text-primary)]">
                      {o.order_number}
                      <span className="block text-[10px] font-normal text-[var(--color-text-muted)]">
                        {new Date(o.created_at).toLocaleString("en-IN")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--color-text-primary)]">
                        {o.shipping_address.recipient_name}
                      </p>
                      <p className="text-[var(--color-text-muted)]">
                        {o.shipping_address.city}, {o.shipping_address.state} {o.shipping_address.pincode}
                      </p>
                    </td>
                    <td className="px-4 py-3 uppercase text-[var(--color-text-secondary)]">
                      {o.payment_method}
                      <span className="block text-[10px] text-[var(--color-text-muted)]">
                        {o.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatINR(o.grand_total_paise)}
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        aria-label={`Status for ${o.order_number}`}
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.order_number, e.target.value as OrderStatus)}
                        className="min-h-[36px] text-xs"
                      >
                        {nextOptions.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={`/api/orders/${encodeURIComponent(o.order_number)}/invoice`}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] px-3 font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        PDF
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
