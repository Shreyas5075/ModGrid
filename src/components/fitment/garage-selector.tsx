"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Car, ChevronDown, Trash2, X } from "lucide-react";
import type { GarageVehicle, VehicleFlatOption } from "@/lib/fitment/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";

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
        const firstGen = d.vehicles.find((v) => v.make_name === "Maruti Suzuki" && v.model_name === "Swift") ?? d.vehicles[0];
        if (firstGen) {
          setSelectedMake(firstGen.make_name);
          setSelectedGenId(firstGen.generation_id);
          setSelectedYear(String(Math.max(firstGen.year_from, 2024)));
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

  async function handleSaveCar(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGen) return;
    setSaving(true);
    try {
      const res = await fetch("/api/garage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generation_id: activeGen.generation_id,
          variant_id: selectedVariantId || null,
          year: Number(selectedYear) || activeGen.year_from,
        }),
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
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="garage-selector-btn"
        className="inline-flex min-h-[40px] max-w-[120px] items-center gap-1.5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-2.5 text-[11px] font-semibold text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent)] cursor-pointer sm:min-h-[44px] sm:max-w-[230px] sm:gap-2 sm:px-3 sm:text-xs"
        aria-label="Select your car in My Garage"
      >
        <Car className="h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
        <span className="truncate">
          {active ? `${active.model_name} ${active.year}` : "Select your car"}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="garage-dialog-title"
        >
          <div className="w-full max-w-lg space-y-5 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="garage-dialog-title" className="font-display text-xl font-bold">
                  My Garage
                </h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Pick from 40 Indian-market vehicles. Saved securely in your browser cookie (max 5).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] cursor-pointer"
                aria-label="Close garage selector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {vehicles.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Saved cars
                </p>
                {vehicles.map((v) => (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      v.is_primary
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10"
                        : "border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSwitchActive(v.id)}
                      className="flex-1 text-left font-medium text-[var(--color-text-primary)] cursor-pointer"
                    >
                      {v.make_name} {v.model_name} · {v.generation_label} ({v.year})
                      {v.variant_name ? ` · ${v.variant_name}` : ""}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClear(v.id)}
                      className="p-1 text-[var(--color-text-muted)] hover:text-[#f87171] cursor-pointer"
                      aria-label={`Remove ${v.model_name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveCar} className="space-y-3 border-t border-[var(--color-border-subtle)] pt-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="mg-make" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                    Make
                  </label>
                  <Select
                    id="mg-make"
                    value={selectedMake}
                    onChange={(e) => {
                      const nextMake = e.target.value;
                      setSelectedMake(nextMake);
                      const first = catalog.find((c) => c.make_name === nextMake);
                      if (first) {
                        setSelectedGenId(first.generation_id);
                        setSelectedYear(String(first.year_to ?? 2025));
                        setSelectedVariantId("");
                      }
                    }}
                  >
                    {makes.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label htmlFor="mg-model" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                    Model &amp; Generation
                  </label>
                  <Select
                    id="mg-model"
                    value={activeGen?.generation_id ?? ""}
                    onChange={(e) => {
                      const g = catalog.find((c) => c.generation_id === e.target.value);
                      setSelectedGenId(e.target.value);
                      setSelectedVariantId("");
                      if (g) setSelectedYear(String(g.year_to ?? 2025));
                    }}
                  >
                    {gensForMake.map((g) => (
                      <option key={g.generation_id} value={g.generation_id}>
                        {g.model_name} — {g.generation_label} ({g.year_from}–{g.year_to ?? "Present"})
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label htmlFor="mg-year" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                    Year
                  </label>
                  <Select
                    id="mg-year"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label htmlFor="mg-variant" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                    Variant (optional)
                  </label>
                  <Select
                    id="mg-variant"
                    value={selectedVariantId}
                    onChange={(e) => setSelectedVariantId(e.target.value)}
                  >
                    <option value="">All trims</option>
                    {activeGen?.variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.trim_name} ({v.fuel_type} · {v.transmission})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Link
                  href="/garage"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] underline underline-offset-2"
                >
                  Open full Garage page
                </Link>
                <div className="flex gap-2">
                  {active && (
                    <Button type="button" variant="outline" size="sm" onClick={() => handleClear()}>
                      Clear all
                    </Button>
                  )}
                  <Button type="submit" size="sm" disabled={saving || !activeGen} data-testid="save-garage-car-btn">
                    {saving ? "Saving…" : "Save & filter"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
