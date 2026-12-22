import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const ROOT = process.cwd();
const STAGE = path.join(ROOT, ".gh-pages-build");
const BASE_PATH = process.env.PAGES_BASE_PATH ?? "/ModGrid";

function copyRecursive(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function writeFile(relPath, content) {
  const target = path.join(STAGE, relPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, "utf8");
}

function removeIfExists(relPath) {
  const target = path.join(STAGE, relPath);
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

console.log(`[ModGrid Pages] Preparing static export staging dir (basePath=${BASE_PATH})...`);
fs.rmSync(STAGE, { recursive: true, force: true });
fs.mkdirSync(STAGE, { recursive: true });

// Copy source, assets, messages, and configs
for (const dir of ["src", "public", "messages"]) {
  copyRecursive(path.join(ROOT, dir), path.join(STAGE, dir));
}
for (const file of ["package.json", "tsconfig.json", "postcss.config.mjs"]) {
  fs.copyFileSync(path.join(ROOT, file), path.join(STAGE, file));
}

// Reuse existing node_modules via directory junction (Windows) or symlink (Linux/macOS)
const nmTarget = path.join(STAGE, "node_modules");
if (!fs.existsSync(nmTarget)) {
  fs.symlinkSync(
    path.join(ROOT, "node_modules"),
    nmTarget,
    process.platform === "win32" ? "junction" : "dir",
  );
}

// Remove server-only routes (incompatible with Next.js static export)
removeIfExists("src/app/api");
removeIfExists("src/app/(admin)");
removeIfExists("src/app/(partner)");
removeIfExists("src/app/(store)/orders");
removeIfExists("src/app/sitemap.ts");
removeIfExists("src/app/robots.ts");

// Static export Next.js config
writeFile(
  "next.config.ts",
  `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: "${BASE_PATH}",
  images: { unoptimized: true },
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  env: {
    NEXT_PUBLIC_BASE_PATH: "${BASE_PATH}",
    NEXT_PUBLIC_STATIC_EXPORT: "true",
  },
};

export default nextConfig;
`,
);

// 1. Static Home Page (zero fs / force-dynamic)
const homeSrc = fs
  .readFileSync(path.join(STAGE, "src/app/(store)/page.tsx"), "utf8")
  .replace('import { listCategories, listProducts } from "@/lib/db";', 'import { SEED_CATEGORIES, SEED_PRODUCTS } from "@/lib/seed/catalog-data";')
  .replace('export const dynamic = "force-dynamic";', "")
  .replace(
    `const [categories, featuredProducts] = await Promise.all([
    listCategories(),
    listProducts({ featuredOnly: true }),
  ]);`,
    `const categories = [...SEED_CATEGORIES].sort((a, b) => a.sort_order - b.sort_order);
  const featuredProducts = SEED_PRODUCTS.filter((p) => p.featured);`,
  );
writeFile("src/app/(store)/page.tsx", homeSrc);

// 2. Static Interactive Shop (client-side search, filters, finishes, 40-car My Garage fitment!)
writeFile(
  "src/components/store/static-shop-client.tsx",
  `"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X, Car } from "lucide-react";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "@/lib/seed/catalog-data";
import { SEED_FITMENTS, SEED_VEHICLE_GENERATIONS } from "@/lib/seed/vehicles-data";
import { FINISH_GROUPS, matchesFinishGroup } from "@/lib/catalog/finishes";
import { matchProductToVehicle } from "@/lib/fitment/matcher";
import type { GarageVehicle } from "@/lib/fitment/types";
import { ProductCard } from "@/components/store/product-card";
import { Input } from "@/components/ui/input";
import { DropdownSelect } from "@/components/ui/dropdown-select";
import { GARAGE_EVENT } from "@/components/fitment/garage-selector";
import { cn } from "@/lib/utils";

const FIT_RANK: Record<string, number> = {
  fits: 0,
  fits_with_notes: 1,
  universal: 2,
  unverified: 3,
  does_not_fit: 4,
};

function loadGarage(): GarageVehicle | null {
  try {
    const raw = window.localStorage.getItem("modgrid_static_garage_v1");
    if (!raw) return null;
    const arr = JSON.parse(raw) as GarageVehicle[];
    return arr.find((v) => v.is_primary) ?? arr[0] ?? null;
  } catch {
    return null;
  }
}

export function StaticShopClient() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [finish, setFinish] = useState("");
  const [legal, setLegal] = useState("");
  const [sort, setSort] = useState("featured");
  const [onlyFits, setOnlyFits] = useState(false);
  const [activeCar, setActiveCar] = useState<GarageVehicle | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    setQ(sp.get("q") ?? "");
    setCategory(sp.get("category") ?? "");
    setFinish(sp.get("finish") ?? "");
    setLegal(sp.get("legal") ?? "");
    setSort(sp.get("sort") ?? "featured");
    setOnlyFits(sp.get("fits") === "1");
    setActiveCar(loadGarage());

    const onChange = () => setActiveCar(loadGarage());
    window.addEventListener(GARAGE_EVENT, onChange);
    return () => window.removeEventListener(GARAGE_EVENT, onChange);
  }, []);

  const results = useMemo(() => {
    const activeGen = activeCar
      ? SEED_VEHICLE_GENERATIONS.find((g) => g.id === activeCar.generation_id) ?? null
      : null;

    let rows = SEED_PRODUCTS.filter((p) => {
      if (category && p.category.slug !== category) return false;
      if (legal && p.legal_status !== legal) return false;
      if (finish && !p.variants.some((v) => matchesFinishGroup(v.finish, finish))) return false;
      if (q.trim()) {
        const hay = [
          p.title,
          p.subtitle,
          p.hsn_code,
          p.category.name,
          ...p.variants.map((v) => v.sku + " " + v.finish),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q.trim().toLowerCase())) return false;
      }
      return true;
    }).map((product) => {
      const pFitments = SEED_FITMENTS.filter((f) => f.product_id === product.id);
      const match = activeCar
        ? matchProductToVehicle({
            isUniversal: product.is_fitment_universal,
            fitments: pFitments,
            vehicle: activeCar,
            generation: activeGen,
          })
        : null;
      return { product, match };
    });

    if (onlyFits && activeCar) {
      rows = rows.filter(
        ({ match }) =>
          match?.status === "fits" ||
          match?.status === "fits_with_notes" ||
          match?.status === "universal",
      );
    }

    if (sort === "price_asc") {
      rows.sort((a, b) => (a.product.variants[0]?.price_paise ?? 0) - (b.product.variants[0]?.price_paise ?? 0));
    } else if (sort === "price_desc") {
      rows.sort((a, b) => (b.product.variants[0]?.price_paise ?? 0) - (a.product.variants[0]?.price_paise ?? 0));
    } else if (activeCar) {
      rows.sort((a, b) => (FIT_RANK[a.match?.status ?? "unverified"] ?? 3) - (FIT_RANK[b.match?.status ?? "unverified"] ?? 3));
    }

    return rows;
  }, [q, category, finish, legal, sort, onlyFits, activeCar]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--color-accent)]">
          Curated Catalog · GST-Inclusive INR
        </p>
        <h1 className="mt-1 font-display text-4xl font-bold uppercase tracking-tight">
          Accessories &amp; Legal Upgrades
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Showing <strong>{results.length}</strong> {results.length === 1 ? "item" : "items"}
          {activeCar ? \` for \${activeCar.make_name} \${activeCar.model_name} (\${activeCar.year})\` : "."}
        </p>
      </div>

      {activeCar && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] px-4 py-3 text-xs text-white">
          <span className="inline-flex items-center gap-2">
            <Car className="h-4 w-4 text-[var(--color-accent)]" />
            Mapped for <strong className="font-display text-base uppercase">{activeCar.make_name} {activeCar.model_name}</strong> ({activeCar.year})
          </span>
          <button
            type="button"
            onClick={() => setOnlyFits((v) => !v)}
            className={cn(
              "rounded-[2px] border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] cursor-pointer",
              onlyFits ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white" : "border-white/30 text-white",
            )}
          >
            {onlyFits ? "Fits My Car Only ✓" : "Show Fits My Car Only"}
          </button>
        </div>
      )}

      <div className="grid gap-2.5 rounded-[2px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] p-2.5 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative sm:col-span-2 lg:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Swift, Creta, dashcam, mats…" className="pl-9 pr-9 text-xs" />
          {q && (
            <button type="button" onClick={() => setQ("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="lg:col-span-2">
          <DropdownSelect value={category} onValueChange={setCategory} placeholder="All categories" options={[{ value: "", label: "All categories" }, ...SEED_CATEGORIES.map((c) => ({ value: c.slug, label: c.name }))]} />
        </div>
        <div className="lg:col-span-2">
          <DropdownSelect value={finish} onValueChange={setFinish} placeholder="All finishes" options={[{ value: "", label: "All finishes" }, ...FINISH_GROUPS.map((f) => ({ value: f.label, label: f.label }))]} />
        </div>
        <div className="lg:col-span-2">
          <DropdownSelect value={legal} onValueChange={setLegal} placeholder="All legal tags" options={[{ value: "", label: "All legal tags" }, { value: "road_legal", label: "Road Legal" }, { value: "needs_rto_approval", label: "Needs RTO Approval" }, { value: "off_road_only", label: "Off-Road Only" }]} />
        </div>
        <div className="lg:col-span-2">
          <DropdownSelect value={sort} onValueChange={setSort} options={[{ value: "featured", label: "Sort: Recommended" }, { value: "price_asc", label: "Price: Low → High" }, { value: "price_desc", label: "Price: High → Low" }]} />
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button type="button" onClick={() => setCategory("")} className={cn("shrink-0 rounded-[2px] border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase cursor-pointer", category === "" ? "border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] text-white" : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)]")}>All</button>
        {SEED_CATEGORIES.map((cat) => (
          <button key={cat.id} type="button" onClick={() => setCategory(category === cat.slug ? "" : cat.slug)} className={cn("shrink-0 rounded-[2px] border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase cursor-pointer", category === cat.slug ? "border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] text-white" : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)]")}>{cat.name}</button>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {results.map(({ product, match }) => (
          <ProductCard key={product.id} product={product} fitmentMatch={match} />
        ))}
      </div>
    </div>
  );
}
`,
);

writeFile(
  "src/app/(store)/shop/page.tsx",
  `import { StaticShopClient } from "@/components/store/static-shop-client";
export default function ShopPage() {
  return <StaticShopClient />;
}
`,
);

// 3. Static PDP (generateStaticParams for ALL 30 products!)
writeFile(
  "src/components/store/static-pdp-client.tsx",
  `"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Check, ShoppingBag, ShieldCheck } from "lucide-react";
import type { ProductWithDetails } from "@/lib/types";
import { SEED_FITMENTS, SEED_VEHICLE_GENERATIONS } from "@/lib/seed/vehicles-data";
import { matchProductToVehicle } from "@/lib/fitment/matcher";
import type { GarageVehicle } from "@/lib/fitment/types";
import { LegalStatusBadge } from "@/components/legal/legal-status-badge";
import { FitmentBadge } from "@/components/fitment/fitment-badge";
import { GARAGE_EVENT } from "@/components/fitment/garage-selector";
import { useCart } from "@/components/store/cart-context";
import { assetPath, discountPercent, formatINR, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function loadGarage(): GarageVehicle | null {
  try {
    const raw = window.localStorage.getItem("modgrid_static_garage_v1");
    if (!raw) return null;
    const arr = JSON.parse(raw) as GarageVehicle[];
    return arr.find((v) => v.is_primary) ?? arr[0] ?? null;
  } catch {
    return null;
  }
}

export function StaticPdpClient({ product }: { product: ProductWithDetails }) {
  const { addItem } = useCart();
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? "");
  const [added, setAdded] = useState(false);
  const [activeCar, setActiveCar] = useState<GarageVehicle | null>(null);

  useEffect(() => {
    setActiveCar(loadGarage());
    const sync = () => setActiveCar(loadGarage());
    window.addEventListener(GARAGE_EVENT, sync);
    return () => window.removeEventListener(GARAGE_EVENT, sync);
  }, []);

  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  if (!variant) return null;

  const pFitments = SEED_FITMENTS.filter((f) => f.product_id === product.id);
  const activeGen = activeCar
    ? SEED_VEHICLE_GENERATIONS.find((g) => g.id === activeCar.generation_id) ?? null
    : null;
  const fitment = matchProductToVehicle({
    isUniversal: product.is_fitment_universal,
    fitments: pFitments,
    vehicle: activeCar,
    generation: activeGen,
  });
  const off = discountPercent(variant.mrp_paise, variant.price_paise);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
        <Link href="/shop" className="inline-flex items-center gap-1 hover:text-[var(--color-text-primary)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Catalog
        </Link>
        <span>/</span>
        <span>{product.category.name}</span>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] border border-[var(--color-bg-carbon)] bg-[#101214]">
            <Image src={assetPath(product.images[0]?.storage_path ?? "/images/cat-aero.webp")} alt={product.title} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Studio preview image · Live store includes moderated real-car installs.
          </p>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            <LegalStatusBadge legalStatus={product.legal_status} verifiedAt={product.legal_status_verified_at} />
            <FitmentBadge match={fitment} />
          </div>

          <h1 className="font-display text-4xl font-bold uppercase leading-[0.98] sm:text-5xl">
            {product.title}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{product.subtitle}</p>

          <div className="rounded-[2px] border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] p-5">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-4xl font-bold tabular-nums">{formatINR(variant.price_paise)}</span>
              {variant.mrp_paise > variant.price_paise && (
                <span className="font-mono text-sm line-through text-[var(--color-text-muted)]">MRP {formatINR(variant.mrp_paise)}</span>
              )}
              {off > 0 && <span className="bg-[var(--color-accent)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-white">-{off}%</span>}
            </div>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
              Incl. {product.gst_rate}% GST · HSN {product.hsn_code} · SKU {variant.sku}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                className={cn(
                  "inline-flex min-h-[42px] items-center gap-2 rounded-[2px] border px-3 text-xs font-semibold cursor-pointer",
                  v.id === variant.id ? "border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] text-white" : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)]",
                )}
              >
                <span className="h-3 w-3 rounded-[1px] border border-black/20" style={{ backgroundColor: v.colour_hex }} />
                {v.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button size="lg" variant="accent" onClick={() => { addItem(variant.id, 1); setAdded(true); setTimeout(() => setAdded(false), 1800); }} className="flex-1 min-w-[180px]">
              {added ? <><Check className="h-4 w-4" /> Added to Bag</> : <><ShoppingBag className="h-4 w-4" /> Add to Bag</>}
            </Button>
            {added && <Button asChild variant="secondary" size="lg"><Link href="/cart">View Bag →</Link></Button>}
          </div>

          <div className="rounded-[2px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] p-4 text-xs text-[var(--color-text-secondary)]">
            <p className="font-semibold text-[var(--color-text-primary)] mb-1 inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[var(--color-legal-ok)]" />
              Fitment &amp; Legal Note
            </p>
            <p>{fitment.notes} {product.legal_status_note}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
`,
);

writeFile(
  "src/app/(store)/products/[slug]/page.tsx",
  `import { notFound } from "next/navigation";
import { SEED_PRODUCTS } from "@/lib/seed/catalog-data";
import { StaticPdpClient } from "@/components/store/static-pdp-client";

export function generateStaticParams() {
  return SEED_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = SEED_PRODUCTS.find((p) => p.slug === slug);
  if (!product) notFound();
  return <StaticPdpClient product={product} />;
}
`,
);

// 4. Static Garage page
writeFile(
  "src/app/(store)/garage/page.tsx",
  `import Link from "next/link";
import { listVehicleFlatOptions } from "@/lib/fitment/client-catalog";
import { Button } from "@/components/ui/button";

export default function GaragePage() {
  const catalog = listVehicleFlatOptions();
  const uniqueModels = new Set(catalog.map((c) => c.model_slug)).size;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border-subtle)] pb-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)]">Fitment Database</p>
          <h1 className="mt-1 font-display text-4xl font-bold uppercase">{uniqueModels} Indian Models Supported</h1>
        </div>
        <Button asChild><Link href="/shop">Open Catalog →</Link></Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
        {catalog.map((c) => (
          <div key={c.generation_id} className="rounded-[2px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-3.5">
            <p className="font-display text-lg font-bold uppercase">{c.make_name} {c.model_name}</p>
            <p className="font-mono text-[10px] uppercase text-[var(--color-text-muted)]">{c.generation_label} ({c.year_from}–{c.year_to ?? "Now"}) · {c.body_style}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
`,
);

// 5. Static Policy pages (generateStaticParams)
const policySrc = fs.readFileSync(path.join(STAGE, "src/app/(store)/policies/[slug]/page.tsx"), "utf8");
writeFile(
  "src/app/(store)/policies/[slug]/page.tsx",
  `export function generateStaticParams() {
  return ["shipping", "returns", "fitment-guarantee", "privacy", "terms"].map((slug) => ({ slug }));
}
${policySrc}`,
);

// 6. Static Cart & Checkout pages (pure client reading SEED_PRODUCTS — zero /api calls!)
writeFile(
  "src/app/(store)/cart/page.tsx",
  `"use client";
import Link from "next/link";
import Image from "next/image";
import { Trash2, ArrowRight } from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import { SEED_PRODUCTS } from "@/lib/seed/catalog-data";
import { assetPath, formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function CartPage() {
  const { items, setItemQty, removeItem, hydrated } = useCart();
  if (!hydrated) return <div className="mx-auto max-w-5xl px-4 py-16 text-sm text-[var(--color-text-muted)]">Loading bag…</div>;
  const rows = items.map((ci) => {
    for (const p of SEED_PRODUCTS) {
      const v = p.variants.find((vv) => vv.id === ci.variant_id);
      if (v) return { ci, p, v, lineTotal: v.price_paise * ci.qty };
    }
    return null;
  }).filter((r): r is NonNullable<typeof r> => r !== null);

  const subtotal = rows.reduce((s, r) => s + r.lineTotal, 0);
  const shipping = subtotal >= 199900 || subtotal === 0 ? 0 : 14900;

  if (rows.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold uppercase">Your bag is empty</h1>
        <Button asChild size="lg"><Link href="/shop">Explore Catalog</Link></Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-display text-4xl font-bold uppercase">Your Bag</h1>
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {rows.map(({ ci, p, v, lineTotal }) => (
            <div key={ci.variant_id} className="flex gap-4 rounded-[2px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4">
              <div className="relative h-24 w-28 shrink-0 bg-[#101214]">
                <Image src={assetPath(p.images[0]?.storage_path ?? "/images/cat-aero.webp")} alt={p.title} fill className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex justify-between gap-2">
                  <div>
                    <Link href={\`/products/\${p.slug}\`} className="font-display text-xl font-bold uppercase hover:text-[var(--color-accent)]">{p.title}</Link>
                    <p className="font-mono text-[10px] uppercase text-[var(--color-text-muted)]">{v.label} · HSN {p.hsn_code}</p>
                  </div>
                  <button type="button" onClick={() => removeItem(ci.variant_id)} className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-accent)] cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                </div>
                <div className="mt-auto flex items-center justify-between">
                  <div className="inline-flex border border-[var(--color-border-strong)]">
                    <button type="button" onClick={() => setItemQty(ci.variant_id, ci.qty - 1)} className="h-8 w-8 cursor-pointer">−</button>
                    <span className="w-8 flex items-center justify-center font-mono text-xs">{ci.qty}</span>
                    <button type="button" onClick={() => setItemQty(ci.variant_id, ci.qty + 1)} className="h-8 w-8 cursor-pointer">+</button>
                  </div>
                  <span className="font-display text-xl font-bold tabular-nums">{formatINR(lineTotal)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        <aside className="lg:col-span-4 rounded-[2px] border border-[var(--color-bg-carbon)] bg-[var(--color-bg-surface)] p-6 space-y-4 self-start">
          <h2 className="font-display text-2xl font-bold uppercase">Summary</h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between"><dt>Subtotal (incl. GST)</dt><dd className="font-mono">{formatINR(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd className="font-mono">{shipping === 0 ? "FREE" : formatINR(shipping)}</dd></div>
            <div className="flex justify-between border-t border-[var(--color-border-subtle)] pt-3 font-display text-xl font-bold"><dt>Total</dt><dd>{formatINR(subtotal + shipping)}</dd></div>
          </dl>
          <Button asChild size="lg" variant="accent" className="w-full"><Link href="/checkout">Proceed <ArrowRight className="h-4 w-4" /></Link></Button>
        </aside>
      </div>
    </div>
  );
}
`,
);

writeFile(
  "src/app/(store)/checkout/page.tsx",
  `import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function StaticCheckoutNotice() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 space-y-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)]">Static GitHub Pages Preview</p>
      <h1 className="font-display text-4xl font-bold uppercase leading-none">Live Checkout Requires Server Deployment</h1>
      <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
        GitHub Pages hosts the static storefront, interactive 40-car My Garage selector, catalog filters,
        and product pages. Razorpay payment verification, GST Tax Invoice PDF generation, COD OTP confirmation,
        Admin CRUD, and partner workshop slot booking run on the full-stack Next.js deployment (Vercel + Supabase).
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Button asChild><Link href="/shop">Continue Browsing</Link></Button>
        <Button asChild variant="outline"><Link href="/workshops">View NH-66 Install Bays</Link></Button>
      </div>
    </div>
  );
}
`,
);

console.log("[ModGrid Pages] Running static Next.js export...");
execSync("npx next build --webpack", { cwd: STAGE, stdio: "inherit" });

const outDir = path.join(ROOT, "out");
fs.rmSync(outDir, { recursive: true, force: true });
copyRecursive(path.join(STAGE, "out"), outDir);
fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
fs.rmSync(STAGE, { recursive: true, force: true });

console.log(`[ModGrid Pages] Static export ready at ${outDir} (including .nojekyll)!`);
