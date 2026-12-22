"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Package, ShoppingCart, LogOut, Store, Car } from "lucide-react";

export function AdminShell({
  email,
  mode,
  children,
}: {
  email: string;
  mode: "supabase" | "demo";
  children: React.ReactNode;
}) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg-base)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="font-display text-lg font-bold">
              Mod<span className="text-[var(--color-accent)]">Grid</span>{" "}
              <span className="ml-1 rounded bg-[var(--color-bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-[var(--color-text-muted)]">
                Admin
              </span>
            </Link>
            <nav className="hidden items-center gap-4 text-sm sm:flex" aria-label="Admin navigation">
              <Link href="/admin" className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Overview
              </Link>
              <Link href="/admin/products" className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                <Package className="h-4 w-4" aria-hidden="true" />
                Products
              </Link>
              <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                Orders
              </Link>
              <Link href="/admin/fitment" className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                <Car className="h-4 w-4" aria-hidden="true" />
                Fitment
              </Link>
              <Link href="/partner" className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                Installs
              </Link>
              <Link href="/admin/moderation" className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                Moderation
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden font-mono text-[var(--color-text-muted)] md:inline">
              {email} ({mode})
            </span>
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] px-3 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              Store
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] px-3 text-[var(--color-text-secondary)] hover:text-[var(--color-legal-offroad)] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
        <nav className="flex gap-4 border-t border-[var(--color-border-subtle)] px-4 py-2 text-xs sm:hidden" aria-label="Mobile admin navigation">
          <Link href="/admin" className="text-[var(--color-text-secondary)]">Overview</Link>
          <Link href="/admin/products" className="text-[var(--color-text-secondary)]">Products</Link>
          <Link href="/admin/orders" className="text-[var(--color-text-secondary)]">Orders</Link>
          <Link href="/admin/fitment" className="text-[var(--color-text-secondary)]">Fitment</Link>
          <Link href="/partner" className="text-[var(--color-text-secondary)]">Installs</Link>
          <Link href="/admin/moderation" className="text-[var(--color-text-secondary)]">Moderation</Link>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
