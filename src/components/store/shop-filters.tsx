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
      {/* Active Car Bar */}
      {activeCar && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-accent)]/35 bg-gradient-to-r from-[var(--color-accent)]/12 via-[var(--color-bg-surface)] to-[var(--color-bg-surface)] px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-2.5 text-[var(--color-text-primary)]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-accent)]/20 text-[var(--color-accent)]">
              <Car className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              Mapped for <strong className="font-display text-sm">{activeCar.make_name} {activeCar.model_name}</strong>{" "}
              <span className="text-[var(--color-text-muted)]">
                ({activeCar.generation_label}, {activeCar.year}{activeCar.variant_name ? ` · ${activeCar.variant_name}` : ""})
              </span>
            </span>
          </span>

          <button
            type="button"
            onClick={() => pushParams({ fits: !current.fits })}
            className={cn(
              "inline-flex min-h-[36px] items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-all cursor-pointer",
              current.fits
                ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[#0b0d10]"
                : "border-[var(--color-border-strong)] bg-[var(--color-bg-base)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]",
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                current.fits ? "bg-[#0b0d10]" : "bg-[#10b981]",
              )}
            />
            {current.fits ? "Fits My Car Only ✓" : "Show Fits My Car Only"}
          </button>
        </div>
      )}

      {/* Search + Custom Dark Dropdown Toolbar */}
      <div className="grid gap-3 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-3.5 sm:grid-cols-2 lg:grid-cols-12">
        <form onSubmit={handleSearchSubmit} className="relative sm:col-span-2 lg:col-span-4">
          <label htmlFor="shop-q" className="sr-only">
            Search products
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <Input
            id="shop-q"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search Swift, Creta, dashcam, mats…"
            className="rounded-xl pl-10 pr-9"
          />
          {searchText && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchText("");
                pushParams({ q: "" });
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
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

      {/* Horizontal Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => pushParams({ category: "" })}
          className={cn(
            "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
            current.category === ""
              ? "border-[var(--color-accent)] bg-[var(--color-accent)]/15 text-[var(--color-accent)]"
              : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]",
          )}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() =>
              pushParams({ category: current.category === cat.slug ? "" : cat.slug })
            }
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              current.category === cat.slug
                ? "border-[var(--color-accent)] bg-[var(--color-accent)]/15 text-[var(--color-accent)]"
                : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]",
            )}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
}
