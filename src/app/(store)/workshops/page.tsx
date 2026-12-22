import Link from "next/link";
import { MapPin, Clock, Wrench, Phone } from "lucide-react";
import { listWorkshops } from "@/lib/workshops/store";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function WorkshopsPage() {
  const workshops = listWorkshops();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <div className="max-w-2xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-accent)]">
          Bundled Installation · SAC 998729 (18% GST)
        </p>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          Udupi · Manipal · Mangalore Bays
        </h1>
        <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
          Add professional fitting at checkout inside our NH-66 launch corridor. Names below are
          <strong> fictional demo placeholders</strong> until real signed partner agreements are finalized.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {workshops.map((ws) => (
          <article
            key={ws.id}
            className="flex flex-col gap-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6"
          >
            <div className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-accent)]">
                {ws.city} · {ws.pincode}
              </span>
              <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
                {ws.name}
              </h2>
            </div>

            <div className="space-y-2 text-xs text-[var(--color-text-secondary)]">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
                {ws.address}
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
                {ws.working_hours}
              </p>
              <p className="flex items-center gap-2 font-mono">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
                {ws.phone}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ws.services.map((svc) => (
                <span
                  key={svc}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-base)] px-2.5 py-0.5 text-[11px] text-[var(--color-text-secondary)]"
                >
                  <Wrench className="h-2.5 w-2.5 text-[var(--color-accent)]" aria-hidden="true" />
                  {svc}
                </span>
              ))}
            </div>

            <div className="mt-auto border-t border-[var(--color-border-subtle)] pt-4 flex items-center justify-between">
              <div>
                <p className="font-display text-lg font-bold tabular-nums">
                  {formatINR(ws.install_price_paise)}
                </p>
                <p className="font-mono text-[10px] text-[var(--color-text-muted)]">
                  Incl. 18% GST · SAC {ws.sac_code}
                </p>
              </div>
              <Button asChild size="sm" variant="secondary">
                <Link href="/shop">Shop &amp; Book</Link>
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
