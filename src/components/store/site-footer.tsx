import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="font-display text-xl font-bold text-[var(--color-text-primary)]">
            Mod<span className="text-[var(--color-accent)]">Grid</span>
          </div>
          <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
            Every mod, mapped to your car. Verified-fitment accessories, road-legal curation, and
            GST-transparent pricing across India.
          </p>
          <p className="font-mono text-xs text-[var(--color-text-muted)]">
            Udupi · Manipal · Mangalore (NH-66)
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
            Store
          </h3>
          <ul className="space-y-2 text-sm text-[var(--color-text-muted)]">
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/shop">All Upgrades</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/shop?legal=road_legal">Road-Legal Picks</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/legal-guide">Road-Legal Guide</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/workshops">Install Bays (NH-66)</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/garage">My Garage</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/cart">Cart</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
            Policies
          </h3>
          <ul className="space-y-2 text-sm text-[var(--color-text-muted)]">
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/policies/shipping">Shipping Policy</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/policies/returns">Returns & Refunds</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/policies/fitment-guarantee">Fitment Guarantee</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/policies/privacy">Privacy Policy</Link></li>
            <li><Link className="hover:text-[var(--color-text-primary)]" href="/policies/terms">Terms of Service</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
            Launch Status
          </h3>
          <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
            Phase 1 Core Store MVP running in <strong className="text-[var(--color-text-secondary)]">test mode</strong>.
            Payments, courier lookup, and OTP confirmation use safe stubs until live credentials are added.
          </p>
          <p className="font-mono text-[11px] text-[var(--color-text-muted)]">
            All prices INR · GST-inclusive · HSN tagged
          </p>
        </div>
      </div>

      <div className="border-t border-[var(--color-border-subtle)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-[var(--color-text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© 2026 ModGrid (modgrid.in) — Demo MVP build.</span>
          <span>Road-legal tags are informational only, not legal advice.</span>
        </div>
      </div>
    </footer>
  );
}
