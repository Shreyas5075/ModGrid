import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { getAvailableFinishes, listCategories, listProducts } from "@/lib/db";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

export const dynamic = "force-dynamic";

interface ShopPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    finish?: string;
    legal?: string;
    sort?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const [categories, finishes, products] = await Promise.all([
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

  const hasFilters = Boolean(params.q || params.category || params.finish || params.legal);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--color-text-primary)] sm:text-4xl">
            Accessories &amp; Legal Upgrades
          </h1>
          <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
            Showing <strong className="text-[var(--color-text-primary)] tabular-nums">{products.length}</strong>{" "}
            GST-inclusive items. Car-specific “My Garage” filter lands in Phase 2.
          </p>
        </div>
        {hasFilters && (
          <Button asChild variant="outline" size="sm">
            <Link href="/shop">Clear filters</Link>
          </Button>
        )}
      </div>

      {/* Filter Form (Server GET — fast over 4G, zero hydration lag, bookmarkable URLs) */}
      <form
        method="GET"
        action="/shop"
        className="mb-8 grid gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="relative lg:col-span-2">
          <label htmlFor="shop-q" className="sr-only">
            Search products
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <Input
            id="shop-q"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search Swift, Creta, dashcam, HSN…"
            className="pl-9"
          />
        </div>

        <div>
          <label htmlFor="shop-cat" className="sr-only">
            Category
          </label>
          <Select id="shop-cat" name="category" defaultValue={params.category ?? ""}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="shop-finish" className="sr-only">
            Finish
          </label>
          <Select id="shop-finish" name="finish" defaultValue={params.finish ?? ""}>
            <option value="">All finishes</option>
            {finishes.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="shop-legal" className="sr-only">
            Road-legal status
          </label>
          <Select id="shop-legal" name="legal" defaultValue={params.legal ?? ""}>
            <option value="">All legal tags</option>
            <option value="road_legal">Road Legal</option>
            <option value="needs_rto_approval">Needs RTO Approval</option>
            <option value="off_road_only">Off-Road Only</option>
          </Select>
        </div>

        <div className="flex gap-2">
          <Select id="shop-sort" name="sort" defaultValue={params.sort ?? "featured"} aria-label="Sort by">
            <option value="featured">Featured</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
            <option value="newest">Newest</option>
          </Select>
          <Button type="submit" size="icon" aria-label="Apply filters" className="shrink-0">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </form>

      {products.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-6 py-16 text-center">
          <p className="font-display text-lg font-semibold text-[var(--color-text-primary)]">
            No upgrades matched your filters.
          </p>
          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            Try clearing a filter or searching by car model (e.g. Swift, Creta, Thar, Virtus).
          </p>
          <Button asChild variant="secondary" className="mt-5">
            <Link href="/shop">Reset catalog</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
