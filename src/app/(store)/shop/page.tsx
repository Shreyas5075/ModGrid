import Link from "next/link";
import { getAvailableFinishes, listCategories, listProducts } from "@/lib/db";
import { getGarageFromCookies } from "@/lib/fitment/garage-cookie";
import { getGenerationById, listAllFitments } from "@/lib/fitment/store";
import { matchProductToVehicle } from "@/lib/fitment/matcher";
import { ProductCard } from "@/components/store/product-card";
import { ShopFilters } from "@/components/store/shop-filters";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

interface ShopPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    finish?: string;
    legal?: string;
    sort?: string;
    fits?: string;
  }>;
}

const FIT_RANK: Record<string, number> = {
  fits: 0,
  fits_with_notes: 1,
  universal: 2,
  unverified: 3,
  does_not_fit: 4,
};

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const [{ active: activeCar }, categories, finishGroups, rawProducts] = await Promise.all([
    getGarageFromCookies(),
    listCategories(),
    getAvailableFinishes(),
    listProducts({
      q: params.q,
      category: params.category,
      finish: params.finish,
      legal: params.legal,
      sort: params.sort,
    }),
  ]);

  const fitments = listAllFitments();
  const activeGen = activeCar ? getGenerationById(activeCar.generation_id) : null;
  const onlyFits = params.fits === "1" && Boolean(activeCar);

  let productsWithFit = rawProducts
    .map((product) => {
      const pFitments = fitments.filter((f) => f.product_id === product.id);
      const match = activeCar
        ? matchProductToVehicle({
            isUniversal: product.is_fitment_universal,
            fitments: pFitments,
            vehicle: activeCar,
            generation: activeGen,
          })
        : null;
      return { product, match };
    })
    .filter(({ match }) => {
      if (!onlyFits || !match) return true;
      return (
        match.status === "fits" ||
        match.status === "fits_with_notes" ||
        match.status === "universal"
      );
    });

  // When a car is active & default sort is used, float verified fits & universals to the top!
  if (activeCar && (!params.sort || params.sort === "featured")) {
    productsWithFit = [...productsWithFit].sort((a, b) => {
      const ra = FIT_RANK[a.match?.status ?? "unverified"] ?? 3;
      const rb = FIT_RANK[b.match?.status ?? "unverified"] ?? 3;
      return ra - rb;
    });
  }

  const count = productsWithFit.length;
  const itemWord = count === 1 ? "item" : "items";
  const hasFilters = Boolean(
    params.q || params.category || params.finish || params.legal || onlyFits,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-accent)]">
            Curated Catalog · GST-Inclusive INR
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
            Accessories &amp; Legal Upgrades
          </h1>
          <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
            Showing <strong className="text-[var(--color-text-primary)] tabular-nums">{count}</strong>{" "}
            {itemWord}
            {activeCar ? (
              <>
                {" "}
                — sorted for <strong className="text-[var(--color-text-secondary)]">{activeCar.make_name} {activeCar.model_name} ({activeCar.year})</strong>
              </>
            ) : (
              ". Select your car in the header to unlock instant fitment mapping."
            )}
          </p>
        </div>

        {hasFilters && (
          <Button asChild variant="outline" size="sm">
            <Link href="/shop">Clear all filters</Link>
          </Button>
        )}
      </div>

      <ShopFilters
        categories={categories}
        finishGroups={finishGroups}
        activeCar={activeCar}
        current={{
          q: params.q ?? "",
          category: params.category ?? "",
          finish: params.finish ?? "",
          legal: params.legal ?? "",
          sort: params.sort ?? "featured",
          fits: onlyFits,
        }}
      />

      {count === 0 ? (
        <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-6 py-16 text-center space-y-3">
          <p className="font-display text-xl font-semibold text-[var(--color-text-primary)]">
            No upgrades matched those filters.
          </p>
          <p className="text-sm text-[var(--color-text-muted)]">
            Try clearing the finish or category filter, or toggle off &ldquo;Fits My Car Only&rdquo;.
          </p>
          <Button asChild variant="secondary" className="mt-2">
            <Link href="/shop">Reset catalog</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {productsWithFit.map(({ product, match }) => (
            <ProductCard key={product.id} product={product} fitmentMatch={match} />
          ))}
        </div>
      )}
    </div>
  );
}
