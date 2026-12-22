"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Car, ChevronDown, Trash2, X, Sparkles, Check } from "lucide-react";
import type { GarageVehicle, VehicleFlatOption } from "@/lib/fitment/types";
import { Button } from "@/components/ui/button";
import { DropdownSelect } from "@/components/ui/dropdown-select";

const QUICK_PICKS: ReadonlyArray<{
  label: string;
  tag: string;
  generation_slug: string;
  year: number;
}> = [
  { label: "Swift Gen 4", tag: "2024+", generation_slug: "maruti-swift-gen4", year: 2024 },
  { label: "Creta Facelift", tag: "2024+", generation_slug: "hyundai-creta-gen2-fl", year: 2024 },
  { label: "Thar 3-Door", tag: "2020+", generation_slug: "mahindra-thar-3door", year: 2024 },
  { label: "Thar Roxx", tag: "5-Door", generation_slug: "mahindra-thar-roxx", year: 2025 },
  { label: "VW Virtus", tag: "1.0 / 1.5 TSI", generation_slug: "vw-virtus-gen1", year: 2024 },
  { label: "VW Polo", tag: "Mk5 GT", generation_slug: "vw-polo-mk5", year: 2021 },
  { label: "Tata Nexon", tag: "Facelift", generation_slug: "tata-nexon-fl", year: 2024 },
  { label: "Innova Hycross", tag: "Hybrid", generation_slug: "toyota-innova-hycross", year: 2024 },
];

export function GarageSelector() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [vehicles, setVehicles] = useState<GarageVehicle[]>([]);
  const [active, setActive] = useState<GarageVehicle | null>(null);
  const [catalog, setCatalog] = useState<VehicleFlatOption[]>([]);

  const [selectedMake, setSelectedMake] = useState("Maruti Suzuki");
  const [selectedGenId, setSelectedGenId] = useState("");
  const [selectedYear, setSelectedYear] = useState("2024");
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/garage")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { vehicles: GarageVehicle[]; active: GarageVehicle | null } | null) => {
        if (!d) return;
        setVehicles(d.vehicles);
        setActive(d.active);
      })
      .catch(() => null);
  }, []);

  useEffect(() => {
    if (!open || catalog.length > 0) return;
    fetch("/api/vehicles")
      .then((r) => r.json())
      .then((d: { vehicles: VehicleFlatOption[] }) => {
        setCatalog(d.vehicles);
        const preferred =
          d.vehicles.find((v) => v.generation_slug === "maruti-swift-gen4") ?? d.vehicles[0];
        if (preferred) {
          setSelectedMake(preferred.make_name);
          setSelectedGenId(preferred.generation_id);
          setSelectedYear(String(Math.max(preferred.year_from, 2024)));
        }
      })
      .catch(() => null);
  }, [open, catalog.length]);

  const makes = Array.from(new Set(catalog.map((c) => c.make_name)));
  const gensForMake = catalog.filter((c) => c.make_name === selectedMake);
  const activeGen = catalog.find((c) => c.generation_id === selectedGenId) ?? gensForMake[0];

  const years: number[] = [];
  if (activeGen) {
    const end = activeGen.year_to ?? 2026;
    for (let y = end; y >= activeGen.year_from; y--) years.push(y);
  }

  async function saveCarPayload(payload: {
    generation_id: string;
    variant_id: string | null;
    year: number;
  }) {
    setSaving(true);
    try {
      const res = await fetch("/api/garage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const d = (await res.json()) as { vehicles: GarageVehicle[]; active: GarageVehicle | null };
        setVehicles(d.vehicles);
        setActive(d.active);
        setOpen(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCar(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGen) return;
    await saveCarPayload({
      generation_id: activeGen.generation_id,
      variant_id: selectedVariantId || null,
      year: Number(selectedYear) || activeGen.year_from,
    });
  }

  async function handleQuickPick(slug: string, year: number) {
    const match = catalog.find((c) => c.generation_slug === slug);
    if (!match) return;
    await saveCarPayload({
      generation_id: match.generation_id,
      variant_id: null,
      year,
    });
  }

  async function handleSwitchActive(id: string) {
    const res = await fetch("/api/garage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vehicle_id: id }),
    });
    if (res.ok) {
      const d = (await res.json()) as { vehicles: GarageVehicle[]; active: GarageVehicle | null };
      setVehicles(d.vehicles);
      setActive(d.active);
      setOpen(false);
      router.refresh();
    }
  }

  async function handleClear(id?: string) {
    const res = await fetch(id ? `/api/garage?id=${encodeURIComponent(id)}` : "/api/garage", {
      method: "DELETE",
    });
    if (res.ok) {
      const d = (await res.json()) as { vehicles: GarageVehicle[]; active: GarageVehicle | null };
      setVehicles(d.vehicles);
      setActive(d.active);
      router.refresh();
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          data-testid="garage-selector-btn"
          className={`inline-flex min-h-[40px] max-w-[130px] items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-semibold transition-all cursor-pointer sm:min-h-[42px] sm:max-w-[230px] sm:gap-2 sm:px-3.5 sm:text-xs ${
            active
              ? "border-[var(--color-accent)]/60 bg-[var(--color-accent)]/10 text-[var(--color-text-primary)] hover:bg-[var(--color-accent)]/15"
              : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
          }`}
          aria-label="Select your car in My Garage"
        >
          <Car className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)] sm:h-4 sm:w-4" aria-hidden="true" />
          <span className="truncate">
            {active ? (
              `${active.model_name} ${active.year}`
            ) : (
              <>
                <span className="sm:hidden">My Car</span>
                <span className="hidden sm:inline">Select your car</span>
              </>
            )}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
        </button>
      </Dialog.Trigger>

      {/* Portal escapes header backdrop-blur containing block so modal centers on full viewport */}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby="garage-dialog-desc"
          className="fixed left-1/2 top-1/2 z-[90] w-[calc(100vw-24px)] max-w-2xl -translate-x-1/2 -translate-y-1/2 max-h-[calc(100vh-32px)] overflow-y-auto rounded-2xl border border-[var(--color-border-strong)] bg-[#11161d] p-5 shadow-[0_32px_100px_rgba(0,0,0,0.85)] sm:p-7 space-y-5 focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <Dialog.Title className="font-display text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                My Garage
              </Dialog.Title>
              <Dialog.Description id="garage-dialog-desc" className="text-xs text-[var(--color-text-muted)]">
                Choose from 40 Indian-market vehicles. Fitment badges update across every product automatically.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] cursor-pointer"
                aria-label="Close garage selector"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* Saved Cars */}
          {vehicles.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Saved in your garage ({vehicles.length}/5)
              </p>
              <div className="space-y-2">
                {vehicles.map((v) => (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                      v.is_primary
                        ? "border-[var(--color-accent)]/60 bg-[var(--color-accent)]/10"
                        : "border-[var(--color-border-subtle)] bg-[var(--color-bg-base)] hover:border-[var(--color-border-strong)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSwitchActive(v.id)}
                      className="flex flex-1 items-center gap-2 text-left font-medium text-[var(--color-text-primary)] cursor-pointer"
                    >
                      {v.is_primary && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" />}
                      <span>
                        {v.make_name} {v.model_name}{" "}
                        <span className="text-[var(--color-text-muted)]">
                          · {v.generation_label} ({v.year}){v.variant_name ? ` · ${v.variant_name}` : ""}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClear(v.id)}
                      className="rounded-lg p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg-elevated)] hover:text-[#f87171] cursor-pointer"
                      aria-label={`Remove ${v.model_name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* One-click popular cars */}
          {catalog.length > 0 && (
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <Sparkles className="h-3 w-3 text-[var(--color-accent)]" aria-hidden="true" />
                Quick select popular cars
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_PICKS.map((pick) => (
                  <button
                    key={pick.generation_slug}
                    type="button"
                    disabled={saving}
                    onClick={() => handleQuickPick(pick.generation_slug, pick.year)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent)]/10 cursor-pointer"
                  >
                    <span>{pick.label}</span>
                    <span className="font-mono text-[10px] text-[var(--color-text-muted)]">
                      {pick.tag}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Full Make / Model / Year / Trim Picker */}
          <form
            onSubmit={handleSaveCar}
            className="space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]/60 p-4"
          >
            <p className="text-xs font-semibold text-[var(--color-text-secondary)]">
              Or pick exact make, generation &amp; variant
            </p>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="mg-make" className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                  Make
                </label>
                <DropdownSelect
                  id="mg-make"
                  ariaLabel="Make"
                  value={selectedMake}
                  onValueChange={(nextMake) => {
                    setSelectedMake(nextMake);
                    const first = catalog.find((c) => c.make_name === nextMake);
                    if (first) {
                      setSelectedGenId(first.generation_id);
                      setSelectedYear(String(first.year_to ?? 2025));
                      setSelectedVariantId("");
                    }
                  }}
                  options={makes.map((m) => ({ value: m, label: m }))}
                />
              </div>

              <div>
                <label htmlFor="mg-year" className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                  Model Year
                </label>
                <DropdownSelect
                  id="mg-year"
                  ariaLabel="Model Year"
                  value={selectedYear}
                  onValueChange={setSelectedYear}
                  options={years.map((y) => ({ value: String(y), label: String(y) }))}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="mg-model" className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                  Model &amp; Generation
                </label>
                <DropdownSelect
                  id="mg-model"
                  ariaLabel="Model & Generation"
                  value={activeGen?.generation_id ?? ""}
                  onValueChange={(val) => {
                    const g = catalog.find((c) => c.generation_id === val);
                    setSelectedGenId(val);
                    setSelectedVariantId("");
                    if (g) setSelectedYear(String(g.year_to ?? 2025));
                  }}
                  options={gensForMake.map((g) => ({
                    value: g.generation_id,
                    label: `${g.model_name} — ${g.generation_label} (${g.year_from}–${g.year_to ?? "Present"})`,
                  }))}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="mg-variant" className="mb-1.5 block text-xs font-medium text-[var(--color-text-muted)]">
                  Trim / Variant (optional)
                </label>
                <DropdownSelect
                  id="mg-variant"
                  ariaLabel="Trim / Variant"
                  value={selectedVariantId}
                  onValueChange={setSelectedVariantId}
                  options={[
                    { value: "", label: "All trims / not sure" },
                    ...(activeGen?.variants.map((v) => ({
                      value: v.id,
                      label: `${v.trim_name} (${v.fuel_type} · ${v.transmission})`,
                    })) ?? []),
                  ]}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--color-border-subtle)]">
              <Link
                href="/garage"
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-[var(--color-text-secondary)] underline underline-offset-2 hover:text-[var(--color-text-primary)]"
              >
                View all 40 supported cars
              </Link>
              <div className="flex gap-2">
                {active && (
                  <Button type="button" variant="outline" size="sm" onClick={() => handleClear()}>
                    Clear car
                  </Button>
                )}
                <Button type="submit" size="sm" disabled={saving || !activeGen} data-testid="save-garage-car-btn">
                  {saving ? "Saving…" : "Save & show fits"}
                </Button>
              </div>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
