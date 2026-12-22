import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { assetPath } from "@/lib/utils";
import { getProductBySlug } from "@/lib/db";
import { getGarageFromCookies } from "@/lib/fitment/garage-cookie";
import { getFitmentsForProduct, getGenerationById } from "@/lib/fitment/store";
import { matchProductToVehicle } from "@/lib/fitment/matcher";
import { FitmentBadge } from "@/components/fitment/fitment-badge";
import { LegalStatusBadge } from "@/components/legal/legal-status-badge";
import { ProductDetailClient } from "@/components/store/product-detail-client";
import { listApprovedPhotos, listApprovedReviews } from "@/lib/trust/store";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, { active: activeCar }] = await Promise.all([
    getProductBySlug(slug),
    getGarageFromCookies(),
  ]);
  if (!product) notFound();

  const pFitments = getFitmentsForProduct(product.id);
  const activeGen = activeCar ? getGenerationById(activeCar.generation_id) : null;
  const fitmentMatch = matchProductToVehicle({
    isUniversal: product.is_fitment_universal,
    fitments: pFitments,
    vehicle: activeCar,
    generation: activeGen,
  });

  const mainImage = assetPath(product.images[0]?.storage_path ?? "/images/cat-aero.webp");
  const approvedPhotos = listApprovedPhotos(product.id);
  const approvedReviews = listApprovedReviews(product.id);
  const defaultVariant = product.variants[0];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: defaultVariant?.sku,
    brand: { "@type": "Brand", name: product.brand_label },
    offers: defaultVariant
      ? {
          "@type": "Offer",
          priceCurrency: "INR",
          price: (defaultVariant.price_paise / 100).toFixed(2),
          availability:
            defaultVariant.stock_qty > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        }
      : undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mb-6 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to shop
        </Link>
        <span>/</span>
        <Link
          href={`/shop?category=${product.category.slug}`}
          className="hover:text-[var(--color-text-primary)]"
        >
          {product.category.name}
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Image Column */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] border border-[var(--color-bg-carbon)] bg-[#101214]">
            <Image
              src={mainImage}
              alt={product.images[0]?.alt_text ?? product.title}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <p className="text-[11px] text-[var(--color-text-muted)]">
            {product.images[0]?.is_real_installed_photo
              ? "Verified real installed photo."
              : "Illustrative studio preview. Approved customer install photos appear below."}
          </p>
        </div>

        {/* Info & Purchase Column */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <LegalStatusBadge
              legalStatus={product.legal_status}
              verifiedAt={product.legal_status_verified_at}
            />
            <FitmentBadge match={fitmentMatch} />
          </div>

          <div
            className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-3.5 py-2.5 text-xs text-[var(--color-text-secondary)]"
            data-testid="fitment-detail-box"
          >
            {fitmentMatch.notes}{" "}
            {fitmentMatch.guarantee_eligible ? (
              <strong className="text-[var(--color-legal-ok)]">Eligible for “Fits or Free Return”.</strong>
            ) : (
              <span className="text-[var(--color-text-muted)]">
                (Not covered by Fits or Free Return guarantee.)
              </span>
            )}
          </div>

          <div>
            <h1 className="font-display text-4xl font-bold uppercase leading-[1.0] tracking-tight text-[var(--color-text-primary)] sm:text-5xl">
              {product.title}
            </h1>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
              {product.subtitle}
            </p>
          </div>

          <ProductDetailClient product={product} />

          {/* Legal guidance box */}
          {product.legal_status_note && (
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 text-xs">
              <p className="mb-1 inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-primary)]">
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                Road-legal note (informational only)
              </p>
              <p className="leading-relaxed text-[var(--color-text-muted)]">
                {product.legal_status_note}{" "}
                <Link href="/legal-guide" className="font-medium text-[var(--color-accent)] underline underline-offset-2 hover:text-[var(--color-accent-hover)]">
                  Read full guide →
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Description & Specs */}
      <div className="mt-12 grid gap-8 border-t border-[var(--color-border-subtle)] pt-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--color-text-primary)]">
            Overview
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {product.description}
          </p>
        </div>

        <div className="lg:col-span-5">
          <h2 className="mb-3 font-display text-xl font-bold text-[var(--color-text-primary)]">
            Specifications
          </h2>
          <dl className="divide-y divide-[var(--color-border-subtle)] rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
            <div className="flex justify-between gap-4 px-4 py-3 text-xs">
              <dt className="text-[var(--color-text-muted)]">HSN Code</dt>
              <dd className="font-mono font-medium text-[var(--color-text-primary)]">{product.hsn_code}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3 text-xs">
              <dt className="text-[var(--color-text-muted)]">GST Rate</dt>
              <dd className="font-mono font-medium text-[var(--color-text-primary)]">{product.gst_rate}% (Incl.)</dd>
            </div>
            {Object.entries(product.specs).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-3 text-xs">
                <dt className="text-[var(--color-text-muted)]">{k}</dt>
                <dd className="text-right font-medium text-[var(--color-text-primary)]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Phase 5: Real Installed Photos & Verified Reviews */}
      <div className="mt-12 grid gap-8 border-t border-[var(--color-border-subtle)] pt-10 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--color-text-primary)]">
            Installed on Real Cars ({approvedPhotos.length})
          </h2>
          {approvedPhotos.length === 0 ? (
            <p className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 text-xs text-[var(--color-text-muted)]">
              No approved customer photos yet. Submitted photos stay hidden until moderated by ModGrid admins.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {approvedPhotos.map((ph) => (
                <figure key={ph.id} className="overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
                  <Image src={ph.storage_path} alt={ph.caption || product.title} width={400} height={300} className="aspect-[4/3] w-full object-cover" />
                  <figcaption className="p-2 text-[11px] text-[var(--color-text-muted)]">{ph.vehicle_label}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--color-text-primary)]">
            Verified-Purchase Reviews ({approvedReviews.length})
          </h2>
          {approvedReviews.length === 0 ? (
            <p className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 text-xs text-[var(--color-text-muted)]">
              Only buyers with a delivered order containing this product can submit a verified review.
            </p>
          ) : (
            <div className="space-y-3">
              {approvedReviews.map((rv) => (
                <article key={rv.id} className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 text-xs space-y-1">
                  <p className="font-semibold text-[var(--color-text-primary)]">{rv.title} · {rv.rating}/5</p>
                  <p className="text-[var(--color-text-secondary)]">{rv.body}</p>
                  <p className="text-[10px] text-[var(--color-legal-ok)]">Verified Purchase — {rv.author_name}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
