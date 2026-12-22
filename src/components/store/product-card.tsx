import Link from "next/link";
import Image from "next/image";
import type { ProductWithDetails } from "@/lib/types";
import type { FitmentMatchResult } from "@/lib/fitment/types";
import { assetPath, discountPercent, formatINR, cn } from "@/lib/utils";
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
  const img = assetPath(product.images[0]?.storage_path ?? "/images/cat-aero.webp");
  const off = defaultVariant
    ? discountPercent(defaultVariant.mrp_paise, defaultVariant.price_paise)
    : 0;
  const isVerifiedFit =
    fitmentMatch?.status === "fits" || fitmentMatch?.status === "fits_with_notes";

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-[2px] border bg-[var(--color-bg-surface)] transition-all duration-150 hover:border-[var(--color-text-primary)]",
        isVerifiedFit
          ? "border-[#0e6f49]/60"
          : "border-[var(--color-border-subtle)]",
      )}
    >
      {/* Crisp dark studio frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#101214]">
        <Image
          src={img}
          alt={product.images[0]?.alt_text ?? product.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-0 top-0 flex flex-wrap gap-1 p-2.5">
          <LegalStatusBadge
            legalStatus={product.legal_status}
            verifiedAt={product.legal_status_verified_at}
          />
        </div>
        {off > 0 && (
          <span className="absolute right-0 top-0 bg-[var(--color-accent)] px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-white">
            -{off}%
          </span>
        )}
      </div>

      {/* Editorial bone-white metadata block */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
          <span className="truncate">{product.category.name}</span>
          <span className="shrink-0 text-[var(--color-text-secondary)]">
            HSN {product.hsn_code}
          </span>
        </div>

        <h3 className="font-display text-xl font-semibold uppercase leading-[1.08] tracking-[0.01em] text-[var(--color-text-primary)] line-clamp-2 group-hover:text-[var(--color-accent)] transition-colors">
          {product.title}
        </h3>

        {fitmentMatch && (
          <FitmentBadge match={fitmentMatch} compact className="self-start" />
        )}

        <p className="text-xs leading-relaxed text-[var(--color-text-muted)] line-clamp-2">
          {product.subtitle}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3">
          <div>
            {defaultVariant && (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold tabular-nums leading-none text-[var(--color-text-primary)]">
                    {formatINR(defaultVariant.price_paise)}
                  </span>
                  {defaultVariant.mrp_paise > defaultVariant.price_paise && (
                    <span className="font-mono text-[11px] tabular-nums text-[var(--color-text-muted)] line-through">
                      {formatINR(defaultVariant.mrp_paise)}
                    </span>
                  )}
                </div>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
                  Incl. {product.gst_rate}% GST · {product.variants.length > 1 ? `${product.variants.length} finishes` : defaultVariant.finish}
                </p>
              </>
            )}
          </div>

          <span className="border border-[var(--color-border-strong)] px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-primary)] transition-colors group-hover:border-[var(--color-bg-carbon)] group-hover:bg-[var(--color-bg-carbon)] group-hover:text-white">
            View →
          </span>
        </div>
      </div>
    </Link>
  );
}
