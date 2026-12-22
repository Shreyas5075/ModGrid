import Link from "next/link";
import { ShieldCheck, AlertTriangle, Compass, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";

const BANNED = [
  "Sirens & emergency audio devices",
  "Police-style or red/blue flashers & strobes",
  "Flame-kit exhaust attachments",
  "Loud / pressure / multi-tone horns",
  "Fake government, police, army, or press stickers & plates",
  "Aftermarket window sunfilms & tints (CMVR Rule 100)",
  "Metal bull bars / tubular crash guards (airbag/pedestrian hazard)",
];

export default function LegalGuidePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-10">
      <div className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-accent)]">
          Road-Legal Transparency
        </p>
        <h1 className="font-display text-3xl font-bold text-[var(--color-text-primary)] sm:text-4xl">
          How ModGrid labels every accessory
        </h1>
        <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
          Every product requires an explicit admin-assigned status before it can be published.
          This guide is plain-language information —{" "}
          <strong>not legal advice or a guarantee against RTO fines or insurance decisions.</strong>
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-2.5 rounded-xl border border-[#10b981]/30 bg-[var(--color-legal-ok-bg)] p-5">
          <ShieldCheck className="h-6 w-6 text-[var(--color-legal-ok)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
            Road Legal
          </h2>
          <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
            Non-structural, bolt-on, or cabin items such as floor mats, airbag-safe seat covers,
            dashcams, detailing gear, and OEM-dimension trim overlays that do not alter RC specs.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-[#f59e0b]/35 bg-[var(--color-legal-warn-bg)] p-5">
          <AlertTriangle className="h-6 w-6 text-[var(--color-legal-warn)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
            Needs RTO Approval
          </h2>
          <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
            Parts that could affect beam aiming, body silhouette, or RC particulars (such as
            aftermarket fog projectors or pronounced aero diffusers). Confirm local Karnataka / state
            RTO rules before fitting.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-[#ef4444]/35 bg-[var(--color-legal-offroad-bg)] p-5">
          <Compass className="h-6 w-6 text-[var(--color-legal-offroad)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
            Off-Road Only
          </h2>
          <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
            Dedicated trail equipment (such as auxiliary spot pods) intended strictly for private
            tracks/trails. Keep opaque covers fitted whenever driving on public roads.
          </p>
        </div>
      </div>

      <section className="space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
        <div className="flex items-center gap-2 text-[var(--color-legal-offroad)]">
          <Ban className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[var(--color-text-primary)]">
            Items permanently banned from ModGrid
          </h2>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          Under Indian Motor Vehicles Act Section 52, CMVR Rule 100, and Supreme Court guidelines,
          ModGrid blocks publishing any of the following categories:
        </p>
        <ul className="grid gap-2 sm:grid-cols-2 text-sm text-[var(--color-text-secondary)]">
          {BANNED.map((item) => (
            <li key={item} className="flex items-start gap-2 rounded-lg bg-[var(--color-bg-base)] px-3 py-2 text-xs">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ef4444]" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <div className="rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
        <strong>Important disclaimer:</strong> Rules vary by state enforcement and vehicle
        homologation. ModGrid does not guarantee legality for any modification on public roads.
        Please consult your local RTO (e.g., KA-20 Udupi/Manipal or KA-19 Mangalore) and your motor
        insurer before installing exterior or electrical parts.
      </div>

      <Button asChild size="lg">
        <Link href="/shop?legal=road_legal">Browse Road-Legal Picks →</Link>
      </Button>
    </div>
  );
}
