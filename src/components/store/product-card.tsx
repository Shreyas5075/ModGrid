import Link from "next/link";
import Image from "next/image";
import type { ProductWithDetails } from "@/lib/types";
import type { FitmentMatchResult } from "@/lib/fitment/types";
import { discountPercent, formatINR, cn } from "@/lib/utils";
import { LegalStatusBadge } from "@/components/legal/legal-status-badge";
import { FitmentBadge } from "@/components/fitment/fitment-badge";

export function ProductCard({
  product,
  fitmentMatch,
}: {
  product: ProductWithDetails;
  fitmentMatch?: FitmentMatchResult | null;
}) {
  const defaultVariant = product.variants[0];
  const img = product.images[0]?.storage_path ?? "/images/cat-aero.webp";
  const off = defaultVariant
    ? discountPercent(defaultVariant.mrp_paise, defaultVariant.price_paise)
    : 0;
  const isVerifiedFit =
    fitmentMatch?.status === "fits" || fitmentMatch?.status === "fits_with_notes";

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border bg-[var(--color-bg-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(0,0,0,0.45)]",
        isVerifiedFit
          ? "border-[#10b981]/35 hover:border-[#10b981]/70"
          : "border-[var(--color-border-subtle)] hover:border-[var(--color-border-strong)]",
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#10141a]">
        <Image
          src={img}
          alt={product.images[0]?.alt_text ?? product.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#13171d]/90 to-transparent"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <LegalStatusBadge
            legalStatus={product.legal_status}
            verifiedAt={product.legal_status_verified_at}
          />
        </div>
        {off > 0 && (
          <span className="absolute right-3 top-3 rounded-lg border border-[var(--color-accent)]/30 bg-[#0b0d10]/85 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-accent)] backdrop-blur-sm">
            -{off}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--color-text-muted)]">
          <span className="truncate font-medium uppercase tracking-wider">
            {product.category.name}
          </span>
          <span className="shrink-0 rounded bg-[var(--color-bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-text-secondary)]">
            HSN {product.hsn_code}
          </span>
        </div>

        <h3 className="font-display text-[17px] font-semibold leading-snug text-[var(--color-text-primary)] line-clamp-2 group-hover:text-white">
          {product.title}
        </h3>

        {fitmentMatch && (
          <FitmentBadge match={fitmentMatch} compact className="self-start" />
        )}

        <p className="text-xs leading-relaxed text-[var(--color-text-muted)] line-clamp-2">
          {product.subtitle}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-[var(--color-border-subtle)]/70 pt-3">
          <div>
            {defaultVariant && (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-lg font-bold tabular-nums text-[var(--color-text-primary)]">
                    {formatINR(defaultVariant.price_paise)}
                  </span>
                  {defaultVariant.mrp_paise > defaultVariant.price_paise && (
                    <span className="text-xs tabular-nums text-[var(--color-text-muted)] line-through">
                      {formatINR(defaultVariant.mrp_paise)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--color-text-muted)]">
                  Incl. {product.gst_rate}% GST · {product.variants.length > 1 ? `${product.variants.length} finishes` : defaultVariant.finish}
                </p>
              </>
            )}
          </div>

          <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-accent)] transition-colors group-hover:bg-[var(--color-accent)] group-hover:text-[#0b0d10]">
            View →
          </span>
        </div>
      </div>
    </Link>
  );
}
