import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { listCategories, listProducts } from "@/lib/db";
import { assetPath } from "@/lib/utils";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const STANDARDS = [
  {
    num: "01",
    title: "Verified Vehicle Fitment",
    body: "Parts mapped across 40 Indian-market models by make, generation, facelift cutoff, and variant. Confirmed fits carry a fits-or-free-return guarantee.",
  },
  {
    num: "02",
    title: "Partner Bay Installation",
    body: "Optional bundled workshop fitting across Udupi, Manipal, and Mangalore billed separately on your GST invoice under SAC 998729.",
  },
  {
    num: "03",
    title: "Road-Legal Curation",
    body: "Sirens, red/blue strobes, flame kits, loud multi-tone horns, fake government plates, sunfilm tints, and metal bull bars are permanently blocked.",
  },
  {
    num: "04",
    title: "Real Installed Archive",
    body: "Every product page supports moderated real-car install photos and verified-purchase reviews from delivered orders only.",
  },
  {
    num: "05",
    title: "Opt-In AI Preview",
    body: "Optional watermarked preview workflow capped at 10 hero products with EXIF stripping, explicit consent, and 30-day automatic deletion.",
  },
];

const HERO_BUILDS = [
  { name: "Maruti Suzuki Swift", spec: "Gen 4 · 2024+", query: "Swift" },
  { name: "Hyundai Creta", spec: "Facelift · 2024+", query: "Creta" },
  { name: "Mahindra Thar", spec: "3-Door · 2020+", query: "Thar" },
  { name: "VW Virtus / Slavia", spec: "1.0 & 1.5 TSI", query: "Virtus" },
];

export default async function HomePage() {
  const [categories, featuredProducts] = await Promise.all([
    listCategories(),
    listProducts({ featuredOnly: true }),
  ]);

  // Diversify featured showcase across distinct categories
  const seenCats = new Set<string>();
  const showcased: typeof featuredProducts = [];
  for (const p of featuredProducts) {
    if (!seenCats.has(p.category.slug)) {
      seenCats.add(p.category.slug);
      showcased.push(p);
    }
  }
  for (const p of featuredProducts) {
    if (showcased.length >= 6) break;
    if (!showcased.some((item) => item.id === p.id)) showcased.push(p);
  }

  return (
    <div>
      {/* Full-Bleed Architectural Motorsport Hero */}
      <section className="relative isolate overflow-hidden bg-[#0c0e10] text-white border-b-2 border-[var(--color-bg-carbon)]">
        <Image
          src={assetPath("/images/hero-car.webp")}
          alt="Dark graphite compact SUV on twilight coastal highway"
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="-z-20 object-cover object-right opacity-75"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0c0e10] via-[#0c0e10]/85 to-[#0c0e10]/20"
        />

        <div className="mx-auto max-w-7xl px-4 pt-16 pb-10 sm:px-6 md:pt-24 md:pb-14">
          <div className="max-w-2xl space-y-6">
            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#c8ccd2]">
              <span className="h-[2px] w-7 bg-[var(--color-accent)]" />
              <span>Coastal Karnataka · NH-66 Launch</span>
            </div>

            <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] tracking-[-0.01em] text-white sm:text-6xl lg:text-[80px]">
              Every mod,
              <br />
              mapped to <span className="text-[var(--color-accent)]">your car.</span>
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-[#cfd3d9] sm:text-base">
              Model-specific automotive hardware and road-legal upgrades built for Indian roads.
              GST-inclusive INR pricing, HSN-tagged tax invoices, and zero guesswork fitment.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild variant="accent" size="lg">
                <Link href="/shop">
                  Explore Catalog
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Link
                href="/legal-guide"
                className="inline-flex min-h-[50px] items-center justify-center rounded-[2px] border border-white/35 bg-white/5 px-6 text-xs font-semibold uppercase tracking-[0.08em] text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-white hover:text-[#101214]"
              >
                Road-Legal Guide
              </Link>
            </div>
          </div>

          {/* Bottom Ruled Telemetry / Popular Builds Strip */}
          <div className="mt-14 grid gap-4 border-t border-white/15 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {HERO_BUILDS.map((car, i) => (
              <Link
                key={car.name}
                href={`/shop?q=${encodeURIComponent(car.query)}`}
                className="group flex items-baseline justify-between border-b border-white/15 pb-3 transition-colors hover:border-[var(--color-accent)] lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4 last:border-r-0"
              >
                <div>
                  <span className="block font-mono text-[10px] text-[#8d949e]">
                    0{i + 1} / {car.spec}
                  </span>
                  <span className="font-display text-lg font-semibold uppercase tracking-[0.02em] text-white group-hover:text-[var(--color-accent)] transition-colors">
                    {car.name}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#8d949e] group-hover:text-white">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Catalog Specifications Bar */}
      <section className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[var(--color-border-subtle)] sm:grid-cols-4 sm:divide-y-0">
          {[
            { k: "40", v: "Indian Models Mapped" },
            { k: "72+", v: "Verified Fitment Links" },
            { k: "18%", v: "GST-Inclusive Pricing" },
            { k: "KA-20/19", v: "Udupi · Manipal · MLR" },
          ].map((stat) => (
            <div key={stat.v} className="px-4 py-5 sm:px-6">
              <p className="font-display text-2xl font-bold uppercase tracking-tight text-[var(--color-text-primary)] sm:text-3xl tabular-nums">
                {stat.k}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
                {stat.v}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border-subtle)] pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Departments / 01–07
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight sm:text-4xl">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-primary)] underline underline-offset-4 hover:text-[var(--color-accent)]"
          >
            View full catalog →
          </Link>
        </div>

        <div className="grid gap-px bg-[var(--color-border-subtle)] border border-[var(--color-border-subtle)] sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className={`group relative flex min-h-[175px] flex-col justify-between bg-[#101214] p-5 text-white overflow-hidden transition-colors ${
                idx === categories.length - 1 ? "sm:col-span-2 lg:col-span-2" : ""
              }`}
            >
              <Image
                src={assetPath(cat.image_url)}
                alt={cat.name}
                fill
                sizes="(max-width: 640px) 100vw, 25vw"
                className="object-cover opacity-50 transition-transform duration-500 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#101214] via-[#101214]/65 to-[#101214]/30"
              />
              <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[#c8ccd2]">
                <span>0{idx + 1}</span>
                <span>HSN {cat.hsn_default}</span>
              </div>
              <div className="relative space-y-1">
                <h3 className="font-display text-2xl font-bold uppercase leading-none text-white group-hover:text-[var(--color-accent)] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#c8ccd2] line-clamp-2">{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Hardware Grid */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border-subtle)] pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Selected Inventory
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight sm:text-4xl">
              Featured Upgrades
            </h2>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link href="/shop">Browse all 30 SKUs</Link>
          </Button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {showcased.slice(0, 6).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Editorial Ruled Specification Ledger (Replaces generic AI icon cards) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12 border-t-2 border-[var(--color-border-strong)] pt-10">
          <div className="lg:col-span-4 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Engineering Standard
            </p>
            <h2 className="font-display text-4xl font-bold uppercase leading-[0.98] tracking-tight text-[var(--color-text-primary)]">
              Built like a parts catalog, not a trinket shop.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
              Five non-negotiable standards governing every SKU, fitment link, and partner workshop
              listed on ModGrid.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--color-border-strong)]/60 border-t border-b border-[var(--color-border-strong)]/60">
            {STANDARDS.map((item) => (
              <div
                key={item.num}
                className="grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6"
              >
                <span className="font-display text-2xl font-bold text-[var(--color-accent)] sm:col-span-1 tabular-nums">
                  {item.num}
                </span>
                <h3 className="font-display text-xl font-bold uppercase tracking-[0.01em] text-[var(--color-text-primary)] sm:col-span-4">
                  {item.title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--color-text-secondary)] sm:col-span-7 sm:text-sm">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NH-66 Launch Corridor Split Band */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="grid overflow-hidden rounded-[2px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] lg:grid-cols-12">
          <div className="bg-[var(--color-bg-carbon)] p-8 text-white lg:col-span-7 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)]">
              Launch Corridor · Coastal Karnataka
            </p>
            <h2 className="font-display text-3xl font-bold uppercase leading-none sm:text-4xl">
              Udupi · Manipal · Mangalore
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[#c8ccd2]">
              Fast 1–2 day corridor dispatch across{" "}
              <span className="font-mono text-xs text-white">576101–576105</span> and{" "}
              <span className="font-mono text-xs text-white">575001–575014</span>, paired with
              optional workshop bay fitting at checkout.
            </p>
          </div>
          <div className="flex flex-col justify-center gap-3 p-8 lg:col-span-5">
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/workshops">View Install Bays</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/garage">Select Your Car</Link>
              </Button>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
              Pan-India shipping active · Demo partner bays labelled clearly
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
