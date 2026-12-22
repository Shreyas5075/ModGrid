"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Car } from "lucide-react";
import type { Category } from "@/lib/types";
import type { GarageVehicle } from "@/lib/fitment/types";
import { Input } from "@/components/ui/input";
import { DropdownSelect } from "@/components/ui/dropdown-select";
import { cn } from "@/lib/utils";

interface ShopFiltersProps {
  categories: Category[];
  finishGroups: string[];
  activeCar: GarageVehicle | null;
  current: {
    q: string;
    category: string;
    finish: string;
    legal: string;
    sort: string;
    fits: boolean;
  };
}

export function ShopFilters({
  categories,
  finishGroups,
  activeCar,
  current,
}: ShopFiltersProps) {
  const router = useRouter();
  const [searchText, setSearchText] = useState(current.q);

  function pushParams(overrides: Partial<ShopFiltersProps["current"]>) {
    const merged = { ...current, q: searchText, ...overrides };
    const sp = new URLSearchParams();
    if (merged.q.trim()) sp.set("q", merged.q.trim());
    if (merged.category) sp.set("category", merged.category);
    if (merged.finish) sp.set("finish", merged.finish);
    if (merged.legal) sp.set("legal", merged.legal);
    if (merged.sort && merged.sort !== "featured") sp.set("sort", merged.sort);
    if (merged.fits) sp.set("fits", "1");
    const qs = sp.toString();
    router.push(qs ? `/shop?${qs}` : "/shop");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    pushParams({ q: searchText });
  }

  return (
    <div className="space-y-4">
      {activeCar && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] px-4 py-3 text-xs text-white">
          <span className="inline-flex items-center gap-2.5">
            <Car className="h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
            <span>
              Mapped for <strong className="font-display text-base uppercase tracking-[0.02em]">{activeCar.make_name} {activeCar.model_name}</strong>{" "}
              <span className="font-mono text-[10px] uppercase text-[#a8aeb8]">
                ({activeCar.generation_label}, {activeCar.year}{activeCar.variant_name ? ` · ${activeCar.variant_name}` : ""})
              </span>
            </span>
          </span>

          <button
            type="button"
            onClick={() => pushParams({ fits: !current.fits })}
            className={cn(
              "inline-flex min-h-[34px] items-center gap-2 rounded-[2px] border px-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors cursor-pointer",
              current.fits
                ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white"
                : "border-white/30 bg-transparent text-white hover:border-white",
            )}
          >
            {current.fits ? "Fits My Car Only ✓" : "Show Fits My Car Only"}
          </button>
        </div>
      )}

      <div className="grid gap-2.5 rounded-[2px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] p-2.5 sm:grid-cols-2 lg:grid-cols-12">
        <form onSubmit={handleSearchSubmit} className="relative sm:col-span-2 lg:col-span-4">
          <label htmlFor="shop-q" className="sr-only">Search products</label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <Input
            id="shop-q"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search Swift, Creta, dashcam, HSN…"
            className="pl-9 pr-9 text-xs"
          />
          {searchText && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchText("");
                pushParams({ q: "" });
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>

        <div className="lg:col-span-2">
          <DropdownSelect
            id="shop-cat"
            ariaLabel="Filter by category"
            value={current.category}
            onValueChange={(val) => pushParams({ category: val })}
            placeholder="All categories"
            options={[
              { value: "", label: "All categories" },
              ...categories.map((c) => ({ value: c.slug, label: c.name })),
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <DropdownSelect
            id="shop-finish"
            ariaLabel="Filter by finish"
            value={current.finish}
            onValueChange={(val) => pushParams({ finish: val })}
            placeholder="All finishes"
            options={[
              { value: "", label: "All finishes" },
              ...finishGroups.map((f) => ({ value: f, label: f })),
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <DropdownSelect
            id="shop-legal"
            ariaLabel="Filter by legal status"
            value={current.legal}
            onValueChange={(val) => pushParams({ legal: val })}
            placeholder="All legal tags"
            options={[
              { value: "", label: "All legal tags" },
              { value: "road_legal", label: "Road Legal" },
              { value: "needs_rto_approval", label: "Needs RTO Approval" },
              { value: "off_road_only", label: "Off-Road Only" },
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <DropdownSelect
            id="shop-sort"
            ariaLabel="Sort products"
            value={current.sort}
            onValueChange={(val) => pushParams({ sort: val || "featured" })}
            options={[
              { value: "featured", label: "Sort: Recommended" },
              { value: "price_asc", label: "Price: Low → High" },
              { value: "price_desc", label: "Price: High → Low" },
              { value: "newest", label: "Newest first" },
            ]}
          />
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => pushParams({ category: "" })}
          className={cn(
            "shrink-0 rounded-[2px] border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer",
            current.category === ""
              ? "border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] text-white"
              : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-primary)]",
          )}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => pushParams({ category: current.category === cat.slug ? "" : cat.slug })}
            className={cn(
              "shrink-0 rounded-[2px] border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer",
              current.category === cat.slug
                ? "border-[var(--color-bg-carbon)] bg-[var(--color-bg-carbon)] text-white"
                : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-primary)]",
            )}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
}
