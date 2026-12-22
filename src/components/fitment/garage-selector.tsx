"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Car, ChevronDown, Trash2, X, Check } from "lucide-react";
import type { GarageVehicle, VehicleFlatOption } from "@/lib/fitment/types";
import { Button } from "@/components/ui/button";
import { DropdownSelect } from "@/components/ui/dropdown-select";
import { listVehicleFlatOptions } from "@/lib/fitment/client-catalog";

const IS_STATIC = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
const STATIC_GARAGE_KEY = "modgrid_static_garage_v1";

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
  { label: "VW Virtus", tag: "TSI", generation_slug: "vw-virtus-gen1", year: 2024 },
  { label: "VW Polo", tag: "Mk5 GT", generation_slug: "vw-polo-mk5", year: 2021 },
  { label: "Tata Nexon", tag: "FL", generation_slug: "tata-nexon-fl", year: 2024 },
  { label: "Innova Hycross", tag: "Hybrid", generation_slug: "toyota-innova-hycross", year: 2024 },
];

export const GARAGE_EVENT = "modgrid:garage-change";

function readLocalGarage(): { vehicles: GarageVehicle[]; active: GarageVehicle | null } {
  try {
    const raw = window.localStorage.getItem(STATIC_GARAGE_KEY);
    if (!raw) return { vehicles: [], active: null };
    const vehicles = JSON.parse(raw) as GarageVehicle[];
    return { vehicles, active: vehicles.find((v) => v.is_primary) ?? vehicles[0] ?? null };
  } catch {
    return { vehicles: [], active: null };
  }
}

function writeLocalGarage(vehicles: GarageVehicle[]) {
  try {
    window.localStorage.setItem(STATIC_GARAGE_KEY, JSON.stringify(vehicles.slice(0, 5)));
    window.dispatchEvent(new Event(GARAGE_EVENT));
  } catch {
    // ignore
  }
}

export function GarageSelector() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [vehicles, setVehicles] = useState<GarageVehicle[]>([]);
  const [active, setActive] = useState<GarageVehicle | null>(null);
  const [catalog, setCatalog] = useState<VehicleFlatOption[]>(() =>
    IS_STATIC ? listVehicleFlatOptions() : [],
  );

  const [selectedMake, setSelectedMake] = useState("Maruti Suzuki");
  const [selectedGenId, setSelectedGenId] = useState("gen-maruti-swift-gen4");
  const [selectedYear, setSelectedYear] = useState("2024");
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (IS_STATIC) {
      const sync = () => {
        const g = readLocalGarage();
        setVehicles(g.vehicles);
        setActive(g.active);
      };
      sync();
      window.addEventListener(GARAGE_EVENT, sync);
      return () => window.removeEventListener(GARAGE_EVENT, sync);
    }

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
    if (!open || IS_STATIC || catalog.length > 0) return;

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
      if (IS_STATIC) {
        const opt = catalog.find((c) => c.generation_id === payload.generation_id);
        if (!opt) return;
        const vObj = payload.variant_id ? opt.variants.find((v) => v.id === payload.variant_id) ?? null : null;
        const nextCar: GarageVehicle = {
          id: `${Date.now()}`,
          generation_id: opt.generation_id,
          variant_id: vObj?.id ?? null,
          year: payload.year,
          nickname: "",
          is_primary: true,
          make_name: opt.make_name,
          model_name: opt.model_name,
          generation_label: opt.generation_label,
          variant_name: vObj?.trim_name ?? null,
        };
        const next = [nextCar, ...vehicles.map((v) => ({ ...v, is_primary: false }))].slice(0, 5);
        writeLocalGarage(next);
        setVehicles(next);
        setActive(nextCar);
        setOpen(false);
        return;
      }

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
    await saveCarPayload({ generation_id: match.generation_id, variant_id: null, year });
  }

  async function handleSwitchActive(id: string) {
    if (IS_STATIC) {
      const next = vehicles.map((v) => ({ ...v, is_primary: v.id === id }));
      writeLocalGarage(next);
      setVehicles(next);
      setActive(next.find((v) => v.is_primary) ?? next[0] ?? null);
      setOpen(false);
      return;
    }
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
    if (IS_STATIC) {
      const next = id ? vehicles.filter((v) => v.id !== id).map((v, i) => ({ ...v, is_primary: i === 0 })) : [];
      writeLocalGarage(next);
      setVehicles(next);
      setActive(next[0] ?? null);
      return;
    }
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
          className={`inline-flex min-h-[40px] max-w-[130px] items-center gap-1.5 rounded-[2px] border px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors cursor-pointer sm:min-h-[42px] sm:max-w-[230px] sm:gap-2 sm:px-3 ${
            active
              ? "border-[var(--color-accent)] bg-[var(--color-accent)]/8 text-[var(--color-text-primary)]"
              : "border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-text-primary)]"
          }`}
          aria-label="Select your car in My Garage"
        >
          <Car className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
          <span className="truncate">
            {active ? (
              `${active.model_name} ${active.year}`
            ) : (
              <>
                <span className="sm:hidden">My Car</span>
                <span className="hidden sm:inline">Select Car</span>
              </>
            )}
          </span>
          <ChevronDown className="h-3 w-3 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-[#101214]/70 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-describedby="garage-dialog-desc"
          className="fixed left-1/2 top-1/2 z-[90] w-[calc(100vw-24px)] max-w-2xl -translate-x-1/2 -translate-y-1/2 max-h-[calc(100vh-32px)] overflow-y-auto rounded-[2px] border-2 border-[var(--color-bg-carbon)] bg-[var(--color-bg-surface)] p-5 shadow-[0_24px_80px_rgba(16,18,20,0.35)] sm:p-7 space-y-5 focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border-subtle)] pb-4">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)]">
                Fitment Selector · 40 Models
              </p>
              <Dialog.Title className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--color-text-primary)] leading-none">
                My Garage
              </Dialog.Title>
              <Dialog.Description id="garage-dialog-desc" className="text-xs text-[var(--color-text-muted)]">
                Every part and badge across ModGrid updates automatically for your active vehicle.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border border-[var(--color-border-strong)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-carbon)] hover:text-white transition-colors cursor-pointer"
                aria-label="Close garage selector"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {vehicles.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-muted)]">
                Saved ({vehicles.length}/5)
              </p>
              <div className="space-y-1.5">
                {vehicles.map((v) => (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between gap-3 rounded-[2px] border px-3 py-2 text-xs ${
                      v.is_primary
                        ? "border-[var(--color-bg-carbon)] bg-[var(--color-bg-elevated)] font-semibold"
                        : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSwitchActive(v.id)}
                      className="flex flex-1 items-center gap-2 text-left text-[var(--color-text-primary)] cursor-pointer"
                    >
                      {v.is_primary && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" />}
                      <span>
                        {v.make_name} {v.model_name}{" "}
                        <span className="font-normal text-[var(--color-text-muted)]">
                          · {v.generation_label} ({v.year}){v.variant_name ? ` · ${v.variant_name}` : ""}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClear(v.id)}
                      className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-accent)] cursor-pointer"
                      aria-label={`Remove ${v.model_name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {catalog.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-muted)]">
                Quick Select
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PICKS.map((pick) => (
                  <button
                    key={pick.generation_slug}
                    type="button"
                    disabled={saving}
                    onClick={() => handleQuickPick(pick.generation_slug, pick.year)}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--color-border-strong)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-bg-carbon)] hover:bg-[var(--color-bg-carbon)] hover:text-white cursor-pointer"
                  >
                    <span>{pick.label}</span>
                    <span className="font-mono text-[9px] uppercase opacity-65">{pick.tag}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSaveCar}
            className="space-y-4 border-t border-[var(--color-border-subtle)] pt-4"
          >
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="mg-make" className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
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
                <label htmlFor="mg-year" className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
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
                <label htmlFor="mg-model" className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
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
                <label htmlFor="mg-variant" className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href="/garage"
                onClick={() => setOpen(false)}
                className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--color-text-secondary)] underline underline-offset-4 hover:text-[var(--color-accent)]"
              >
                All 40 supported models
              </Link>
              <div className="flex gap-2">
                {active && (
                  <Button type="button" variant="outline" size="sm" onClick={() => handleClear()}>
                    Clear
                  </Button>
                )}
                <Button type="submit" variant="accent" size="sm" disabled={saving || !activeGen} data-testid="save-garage-car-btn">
                  {saving ? "Saving…" : "Save & Show Fits"}
                </Button>
              </div>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
