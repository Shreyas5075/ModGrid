"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import { GarageSelector } from "@/components/fitment/garage-selector";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/garage", label: "My Garage" },
  { href: "/workshops", label: "Install Bays" },
  { href: "/legal-guide", label: "Road-Legal" },
  ...(process.env.NEXT_PUBLIC_STATIC_EXPORT === "true" ? [] : [{ href: "/admin", label: "Admin" }]),
];

export function SiteHeader() {
  const { totalCount, hydrated } = useCart();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]/95 backdrop-blur-sm">
      {/* Ruled motorsport announcement bar */}
      <div className="bg-[var(--color-bg-carbon)] text-[#c8ccd2]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] sm:px-6">
          <span className="truncate">
            NH-66 Corridor: <strong className="text-white">Udupi · Manipal · Mangalore</strong> (KA-20 / KA-19)
          </span>
          <span className="hidden sm:inline text-[#9aa0a9]">
            40 Indian Models Mapped · GST-Inclusive INR
          </span>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        {/* Brand Wordmark */}
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2.5 text-[var(--color-text-primary)]"
          aria-label="ModGrid Home"
        >
          <span className="grid h-7 w-7 grid-cols-2 gap-[2px] bg-[var(--color-bg-carbon)] p-[4px]">
            <span className="bg-[var(--color-accent)]" />
            <span className="bg-white" />
            <span className="bg-white/35" />
            <span className="bg-white/80" />
          </span>
          <span className="font-display text-2xl font-bold uppercase tracking-[0.04em] leading-none">
            Mod<span className="text-[var(--color-accent)]">Grid</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href || (link.href !== "/" && pathname?.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative py-1 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors",
                  active
                    ? "text-[var(--color-text-primary)] after:absolute after:bottom-[-2px] after:inset-x-0 after:h-[2px] after:bg-[var(--color-accent)]"
                    : "text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <GarageSelector />
          <Link
            href="/cart"
            className="relative inline-flex min-h-[40px] items-center gap-2 rounded-[2px] border border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[var(--color-accent)] hover:border-[var(--color-accent)] sm:min-h-[42px] sm:px-4"
            aria-label={`Cart with ${hydrated ? totalCount : 0} items`}
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Bag</span>
            <span
              data-testid="cart-badge"
              className="inline-flex h-5 min-w-[20px] items-center justify-center bg-white/15 px-1 font-mono text-[11px] font-semibold tabular-nums text-white"
            >
              {hydrated ? totalCount : 0}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[var(--color-border-strong)] text-[var(--color-text-primary)] md:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <nav
          className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-2 md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="divide-y divide-[var(--color-border-subtle)]">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[46px] items-center text-xs font-semibold uppercase tracking-[0.1em] text-[var(--color-text-primary)] hover:text-[var(--color-accent)]"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
