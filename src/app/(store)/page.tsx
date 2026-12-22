import Link from "next/link";
import Image from "next/image";
import {
  CheckCircle2,
  Wrench,
  ShieldCheck,
  Camera,
  Sparkles,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { listCategories, listProducts } from "@/lib/db";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const PILLARS = [
  {
    icon: CheckCircle2,
    title: "Verified Fitment",
    body: "Mapped across 40 Indian vehicles by make, generation & variant — backed by fits-or-free-return.",
  },
  {
    icon: Wrench,
    title: "Bundled Installation",
    body: "Add partner bay slots in Udupi, Manipal & Mangalore directly at checkout (SAC 998729).",
  },
  {
    icon: ShieldCheck,
    title: "Road-Legal Curation",
    body: "Zero sirens, red/blue strobes, dark sunfilm, or bull bars. Every SKU carries an explicit legal tag.",
  },
  {
    icon: Camera,
    title: "Real Installed Photos",
    body: "Moderated customer install gallery on real cars so you know how every part sits.",
  },
  {
    icon: Sparkles,
    title: "Indicative AI Preview",
    body: "Optional watermarked preview tool with EXIF stripping & 30-day auto-purge (rolling out to 10 hero parts).",
  },
];

const HERO_CARS = [
  { name: "Maruti Suzuki Swift", tag: "Gen 4 · 2024+", query: "Swift" },
  { name: "Hyundai Creta", tag: "Facelift · 2024+", query: "Creta" },
  { name: "Mahindra Thar", tag: "3-Door · 2020+", query: "Thar" },
  { name: "VW Virtus / Slavia", tag: "1.0 & 1.5 TSI", query: "Virtus" },
];

export default async function HomePage() {
  const [categories, featuredProducts] = await Promise.all([
    listCategories(),
    listProducts({ featuredOnly: true }),
  ]);

  // Pick one featured upgrade per category first so the home grid showcases full category variety
  const seenCats = new Set<string>();
  const showcasedProducts: typeof featuredProducts = [];
  for (const p of featuredProducts) {
    if (!seenCats.has(p.category.slug)) {
      seenCats.add(p.category.slug);
      showcasedProducts.push(p);
    }
  }
  for (const p of featuredProducts) {
    if (showcasedProducts.length >= 6) break;
    if (!showcasedProducts.some((item) => item.id === p.id)) {
      showcasedProducts.push(p);
    }
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative isolate overflow-hidden border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
        <div className="relative mx-auto min-h-[500px] max-w-7xl px-4 py-14 sm:px-6 md:flex md:min-h-[560px] md:items-center md:py-20">
          {/* Background image */}
          <Image
            src="/images/hero-car.webp"
            alt="Dark graphite compact SUV on twilight coastal highway"
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            className="-z-20 object-cover object-right opacity-70"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0B0D10] via-[#0B0D10]/90 to-[#0B0D10]/25"
          />

          <div className="max-w-2xl space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)]/80 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--color-text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--color-accent)]" />
              NH-66 Coastal Karnataka · KA-20 &amp; KA-19
            </p>

            <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-6xl">
              Every mod, <span className="text-[var(--color-accent)]">mapped</span> to your car.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--color-text-secondary)] sm:text-lg">
              Car accessories and road-legal upgrades built for Indian roads. Transparent
              GST-inclusive INR pricing, HSN-tagged invoices, and zero guesswork fitment.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg">
                <Link href="/shop">
                  Shop catalog
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/legal-guide">Road-legal guide</Link>
              </Button>
            </div>

            {/* Quick vehicle starter pills */}
            <div className="pt-4">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--color-text-muted)]">
                Popular builds · 40 Indian models mapped
              </p>
              <div className="flex flex-wrap gap-2">
                {HERO_CARS.map((car) => (
                  <Link
                    key={car.name}
                    href={`/shop?q=${encodeURIComponent(car.query)}`}
                    className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)]/85 px-3 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent)]"
                  >
                    <span>{car.name}</span>
                    <span className="font-mono text-[10px] text-[var(--color-text-muted)]">
                      {car.tag}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              Shop by category
            </h2>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              Curated legal-first categories — zero banned strobes, sirens, tints, or bull bars.
            </p>
          </div>
          <Link
            href="/shop"
            className="text-sm font-semibold text-[var(--color-accent)] hover:underline"
          >
            View all 30 items →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className={`group relative flex min-h-[155px] flex-col justify-end overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 transition-colors hover:border-[var(--color-accent)] ${
                idx === categories.length - 1 ? "sm:col-span-2 lg:col-span-2" : ""
              }`}
            >
              <Image
                src={cat.image_url}
                alt={cat.name}
                fill
                sizes="(max-width: 640px) 100vw, 25vw"
                className="object-cover opacity-55 transition-transform duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B0D10] via-[#0B0D10]/70 to-transparent"
              />
              <div className="relative space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-accent)]">
                  HSN {cat.hsn_default} · {cat.gst_rate_default}% GST
                </span>
                <h3 className="font-display text-lg font-semibold text-[var(--color-text-primary)]">
                  {cat.name}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">
                  {cat.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Upgrades */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              Popular upgrades
            </h2>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              Every price is INR, GST-inclusive with downloadable HSN tax invoice.
            </p>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link href="/shop">Browse full catalog</Link>
          </Button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {showcasedProducts.slice(0, 6).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Five Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-10">
          <div className="mb-8 max-w-xl">
            <h2 className="font-display text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
              Five rules ModGrid is built on
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              India’s accessory market is noisy. We compete on precision, safety, and honest fitment data.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="space-y-2.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-base)] p-4"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-sm font-semibold text-[var(--color-text-primary)]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
                    {pillar.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Launch Corridor Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[var(--color-accent)]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Launch Corridor · Coastal Karnataka
            </p>
            <h2 className="font-display text-2xl font-bold text-[var(--color-text-primary)]">
              Udupi · Manipal · Mangalore (NH-66)
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
              Express 1–2 day coastal delivery across pincodes{" "}
              <span className="font-mono text-xs">576101–576105</span> (Udupi/Manipal) and{" "}
              <span className="font-mono text-xs">575001–575014</span> (Mangalore/Surathkal), plus
              optional partner workshop slot booking at checkout.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button asChild size="lg">
              <Link href="/workshops">View install bays</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/shop">Shop upgrades</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
