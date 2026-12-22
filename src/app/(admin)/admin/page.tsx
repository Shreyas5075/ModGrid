import Link from "next/link";
import { redirect } from "next/navigation";
import { Package, ShoppingCart, ShieldCheck, IndianRupee } from "lucide-react";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { listAllOrders, listProducts } from "@/lib/db";
import { formatINR } from "@/lib/utils";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect("/admin/login");

  const [products, orders] = await Promise.all([
    listProducts({ includeDrafts: true }),
    listAllOrders(),
  ]);

  const revenuePaise = orders
    .filter((o) => o.payment_status === "paid" || o.payment_method === "cod")
    .reduce((sum, o) => sum + o.grand_total_paise, 0);

  return (
    <AdminShell email={admin.email} mode={admin.mode}>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">Overview</h1>
            <p className="text-xs text-[var(--color-text-muted)]">
              Phase 1 Core Store console ({admin.mode === "demo" ? "local JSON demo store" : "Supabase Postgres"}).
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm">
              <Link href="/admin/products">Manage products</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/admin/orders">View orders</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <Package className="mb-2 h-5 w-5 text-[var(--color-accent)]" aria-hidden="true" />
            <p className="text-xs text-[var(--color-text-muted)]">Total Products</p>
            <p className="font-display text-3xl font-bold tabular-nums">{products.length}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <ShoppingCart className="mb-2 h-5 w-5 text-[var(--color-legal-ok)]" aria-hidden="true" />
            <p className="text-xs text-[var(--color-text-muted)]">Total Orders</p>
            <p className="font-display text-3xl font-bold tabular-nums">{orders.length}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <IndianRupee className="mb-2 h-5 w-5 text-[var(--color-legal-warn)]" aria-hidden="true" />
            <p className="text-xs text-[var(--color-text-muted)]">Order Value (Incl. GST)</p>
            <p className="font-display text-3xl font-bold tabular-nums">{formatINR(revenuePaise)}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <ShieldCheck className="mb-2 h-5 w-5 text-[#38bdf8]" aria-hidden="true" />
            <p className="text-xs text-[var(--color-text-muted)]">Published Road-Legal</p>
            <p className="font-display text-3xl font-bold tabular-nums">
              {products.filter((p) => p.status === "published" && p.legal_status === "road_legal").length}
            </p>
          </div>
        </div>

        <section className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-[var(--color-accent)] hover:underline">
              See all →
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Order #</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-4 font-mono text-[var(--color-text-primary)]">{o.order_number}</td>
                      <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                        {o.shipping_address.recipient_name} ({o.shipping_address.city})
                      </td>
                      <td className="py-2.5 pr-4 uppercase text-[var(--color-text-muted)]">
                        {o.payment_method} / {o.payment_status}
                      </td>
                      <td className="py-2.5 pr-4 capitalize text-[var(--color-text-primary)]">{o.status}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{formatINR(o.grand_total_paise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
