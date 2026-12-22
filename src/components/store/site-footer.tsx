import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t-2 border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] text-[#c8ccd2]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 text-white">
            <span className="grid h-6 w-6 grid-cols-2 gap-[2px] bg-white/10 p-[3px]">
              <span className="bg-[var(--color-accent)]" />
              <span className="bg-white" />
              <span className="bg-white/35" />
              <span className="bg-white/80" />
            </span>
            <span className="font-display text-2xl font-bold uppercase tracking-[0.04em]">
              Mod<span className="text-[var(--color-accent)]">Grid</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#9aa0a9]">
            Vehicle-specific automotive accessories and road-legal upgrades engineered for Indian roads.
            Verified by make, generation, and trim.
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#7c838d]">
            Udupi · Manipal · Mangalore (NH-66)
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
            Catalog
          </h3>
          <ul className="space-y-2 text-xs text-[#9aa0a9]">
            <li><Link className="hover:text-white transition-colors" href="/shop">All Parts &amp; Upgrades</Link></li>
            <li><Link className="hover:text-white transition-colors" href="/shop?legal=road_legal">Road-Legal Picks</Link></li>
            <li><Link className="hover:text-white transition-colors" href="/garage">My Garage (40 Models)</Link></li>
            <li><Link className="hover:text-white transition-colors" href="/workshops">NH-66 Install Bays</Link></li>
            <li><Link className="hover:text-white transition-colors" href="/legal-guide">Road-Legal Guide</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
            Policies
          </h3>
          <ul className="space-y-2 text-xs text-[#9aa0a9]">
            <li><Link className="hover:text-white transition-colors" href="/policies/shipping">Shipping Policy</Link></li>
            <li><Link className="hover:text-white transition-colors" href="/policies/returns">Returns &amp; Refunds</Link></li>
            <li><Link className="hover:text-white transition-colors" href="/policies/fitment-guarantee">Fitment Guarantee</Link></li>
            <li><Link className="hover:text-white transition-colors" href="/policies/privacy">Privacy Policy</Link></li>
            <li><Link className="hover:text-white transition-colors" href="/policies/terms">Terms of Service</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
            Tax &amp; Compliance
          </h3>
          <p className="text-xs leading-relaxed text-[#9aa0a9]">
            All prices displayed in INR inclusive of GST. Hardware &amp; accessories carry HSN codes;
            partner workshop installation is billed under SAC 998729.
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#7c838d]">
            Demo Storefront · Test Mode Active
          </p>
        </div>
      </div>

      <div className="border-t border-[var(--color-border-dark)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 font-mono text-[10px] uppercase tracking-[0.06em] text-[#7c838d] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© 2026 ModGrid (modgrid.in)</span>
          <span>Road-legal tags are informational only, not legal advice.</span>
        </div>
      </div>
    </footer>
  );
}
