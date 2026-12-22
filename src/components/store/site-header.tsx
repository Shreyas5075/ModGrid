"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, ShoppingBag, X, ShieldCheck, MapPin } from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import { GarageSelector } from "@/components/fitment/garage-selector";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/garage", label: "My Garage" },
  { href: "/workshops", label: "Install Bays" },
  { href: "/legal-guide", label: "Road-Legal" },
  { href: "/admin", label: "Admin" },
];

export function SiteHeader() {
  const { totalCount, hydrated } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]/95 backdrop-blur-md">
      {/* Subtle launch strip */}
      <div className="border-b border-[var(--color-border-subtle)] bg-[#0f1318]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-1.5 text-[11px] text-[var(--color-text-muted)] sm:px-6">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
            Launching in <strong className="text-[var(--color-text-secondary)]">Udupi · Manipal · Mangalore</strong> (KA-20 / KA-19)
          </span>
          <span className="hidden items-center gap-1 sm:inline-flex">
            <ShieldCheck className="h-3 w-3 text-[#34d399]" aria-hidden="true" />
            Razorpay Test Mode · GST-Inclusive INR
          </span>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        {/* Brand Wordmark */}
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight text-[var(--color-text-primary)]"
          aria-label="ModGrid Home"
        >
          <span className="grid h-8 w-8 grid-cols-2 gap-0.5 rounded-md bg-[var(--color-bg-elevated)] p-1.5 border border-[var(--color-border-strong)]">
            <span className="rounded-[2px] bg-[var(--color-accent)]" />
            <span className="rounded-[2px] bg-[var(--color-text-primary)]/80" />
            <span className="rounded-[2px] bg-[var(--color-text-primary)]/40" />
            <span className="rounded-[2px] bg-[var(--color-accent)]/70" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight">
            Mod<span className="text-[var(--color-accent)]">Grid</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <GarageSelector />
          <Link
            href="/cart"
            className="relative inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-3.5 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-bg-elevated)]"
            aria-label={`Cart with ${hydrated ? totalCount : 0} items`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            <span
              data-testid="cart-badge"
              className={cn(
                "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-medium tabular-nums",
                hydrated && totalCount > 0
                  ? "bg-[var(--color-accent)] text-[var(--color-accent-foreground)]"
                  : "bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)]",
              )}
            >
              {hydrated ? totalCount : 0}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] text-[var(--color-text-primary)] md:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <nav
          className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-3 md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)]"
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
