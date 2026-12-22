import Link from "next/link";
import Image from "next/image";
import type { ProductWithDetails } from "@/lib/types";
import type { FitmentMatchResult } from "@/lib/fitment/types";
import { discountPercent, formatINR } from "@/lib/utils";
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

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] transition-colors hover:border-[var(--color-border-strong)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#10141a]">
        <Image
          src={img}
          alt={product.images[0]?.alt_text ?? product.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <LegalStatusBadge
            legalStatus={product.legal_status}
            verifiedAt={product.legal_status_verified_at}
          />
        </div>
        {off > 0 && (
          <span className="absolute right-3 top-3 rounded-md bg-[var(--color-bg-base)]/90 px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--color-accent)]">
            -{off}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--color-text-muted)]">
          <span className="truncate uppercase tracking-wider">{product.category.name}</span>
          <span className="font-mono shrink-0">HSN {product.hsn_code}</span>
        </div>

        <h3 className="font-display text-base font-semibold leading-snug text-[var(--color-text-primary)] line-clamp-2">
          {product.title}
        </h3>

        {fitmentMatch && (
          <FitmentBadge match={fitmentMatch} compact className="self-start" />
        )}

        <p className="text-xs leading-relaxed text-[var(--color-text-muted)] line-clamp-2">
          {product.subtitle}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3 border-t border-[var(--color-border-subtle)]/70">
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
                  Incl. {product.gst_rate}% GST
                </p>
              </>
            )}
          </div>

          <span className="text-xs font-semibold text-[var(--color-accent)] group-hover:underline">
            View →
          </span>
        </div>
      </div>
    </Link>
  );
}
