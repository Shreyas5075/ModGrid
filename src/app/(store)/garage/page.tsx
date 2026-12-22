import Link from "next/link";
import { Car, ArrowRight } from "lucide-react";
import { getGarageFromCookies } from "@/lib/fitment/garage-cookie";
import { listVehicleFlatOptions } from "@/lib/fitment/store";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function GaragePage() {
  const [{ vehicles, active }, catalog] = await Promise.all([
    getGarageFromCookies(),
    Promise.resolve(listVehicleFlatOptions()),
  ]);

  const uniqueModels = new Set(catalog.map((c) => c.model_slug)).size;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-accent)]">
          My Garage · {uniqueModels} Indian Vehicles Supported
        </p>
        <h1 className="font-display text-3xl font-bold">Your saved cars</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Use the header car selector to add or switch your active car. Compatibility badges update
          across the entire storefront.
        </p>
      </div>

      {vehicles.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-10 text-center space-y-3">
          <Car className="mx-auto h-10 w-10 text-[var(--color-accent)]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold">No car selected yet</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Click <strong>“Select your car”</strong> in the top bar to pick your make, model,
            generation, and year.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className={`rounded-xl border p-5 space-y-2 ${
                active?.id === v.id
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)]/5"
                  : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-lg font-bold">
                  {v.make_name} {v.model_name}
                </span>
                {active?.id === v.id && (
                  <span className="rounded-full bg-[var(--color-accent)] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0b0d10]">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {v.generation_label} · {v.year} {v.variant_name ? `· ${v.variant_name}` : "· All trims"}
              </p>
              <Button asChild size="sm" variant="secondary" className="mt-2">
                <Link href="/shop?fits=1">
                  Shop verified parts
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Supported 40-Car Matrix */}
      <section className="space-y-4 border-t border-[var(--color-border-subtle)] pt-8">
        <h2 className="font-display text-xl font-bold">
          Supported Indian Market Vehicles ({uniqueModels} models)
        </h2>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {catalog.map((c) => (
            <div
              key={c.generation_id}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-3"
            >
              <p className="font-semibold text-[var(--color-text-primary)]">
                {c.make_name} {c.model_name}
              </p>
              <p className="text-[var(--color-text-muted)]">
                {c.generation_label} ({c.year_from}–{c.year_to ?? "Present"}) · {c.body_style}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
