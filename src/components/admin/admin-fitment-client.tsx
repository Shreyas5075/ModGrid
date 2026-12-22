"use client";

import { useState } from "react";
import { Download, Upload, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { VehicleFlatOption } from "@/lib/fitment/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

interface ImportReport {
  total_rows: number;
  succeeded_rows: number;
  failed_rows: number;
  errors: Array<{ row_number: number; error: string; raw_row: string }>;
  error_report_csv: string;
}

const SAMPLE_CSV = `product_slug,generation_slug,compatibility_status,fitment_notes,requires_drilling
stainless-sill-scuff-plates-4pc,maruti-swift-gen4,verified,Direct 3M foam tape mount,false
stainless-sill-scuff-plates-4pc,hyundai-creta-gen2-fl,verified,Facelift sill contour verified,false
bad-slug-example,maruti-swift-gen4,verified,Should be rejected,false`;

export function AdminFitmentClient({
  vehicles,
  fitmentCount,
}: {
  vehicles: VehicleFlatOption[];
  fitmentCount: number;
}) {
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleImport() {
    setBusy(true);
    setReport(null);
    try {
      const res = await fetch("/api/admin/fitment/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText }),
      });
      const data = (await res.json()) as ImportReport;
      setReport(data);
    } finally {
      setBusy(false);
    }
  }

  function downloadErrorReport() {
    if (!report?.error_report_csv) return;
    const blob = new Blob([report.error_report_csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modgrid-fitment-import-errors.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const uniqueModels = new Set(vehicles.map((v) => v.model_slug)).size;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Fitment Engine &amp; CSV Tools</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            {uniqueModels} Indian models ({vehicles.length} generations) · {fitmentCount} product-to-vehicle links loaded.
          </p>
        </div>
        <Button asChild variant="secondary" size="sm">
          <a href="/api/admin/fitment/export">
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Fitments CSV
          </a>
        </Button>
      </div>

      {/* Bulk CSV Import */}
      <section className="space-y-4 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] p-5">
        <h2 className="font-display text-lg font-semibold">Bulk Import Compatibility CSV</h2>
        <p className="text-xs text-[var(--color-text-muted)]">
          Required columns: <code className="font-mono">product_slug,generation_slug,compatibility_status</code> (optional: <code className="font-mono">fitment_notes,requires_drilling</code>). Invalid rows are rejected cleanly with a downloadable error report.
        </p>

        <Textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="min-h-[150px] font-mono text-xs"
          aria-label="Fitment CSV content"
        />

        <div className="flex flex-wrap gap-3">
          <Button onClick={handleImport} disabled={busy} data-testid="csv-import-btn">
            <Upload className="h-4 w-4" aria-hidden="true" />
            {busy ? "Validating…" : "Validate & Import CSV"}
          </Button>
        </div>

        {report && (
          <div className="space-y-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-base)] p-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-legal-ok)]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Succeeded: {report.succeeded_rows} / {report.total_rows}
              </span>
              {report.failed_rows > 0 && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-legal-warn)]">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  Rejected: {report.failed_rows}
                </span>
              )}
              {report.error_report_csv && (
                <Button size="sm" variant="outline" onClick={downloadErrorReport} data-testid="download-error-csv-btn">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download Error Report CSV
                </Button>
              )}
            </div>

            {report.errors?.length > 0 && (
              <ul className="space-y-1 text-[var(--color-legal-offroad)] font-mono text-[11px]">
                {report.errors.map((err) => (
                  <li key={err.row_number}>Row {err.row_number}: {err.error}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Vehicle Database Preview */}
      <div className="overflow-x-auto rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3 font-semibold">Make / Model</th>
              <th className="px-4 py-3 font-semibold">Generation Slug</th>
              <th className="px-4 py-3 font-semibold">Years</th>
              <th className="px-4 py-3 font-semibold">Demand</th>
              <th className="px-4 py-3 font-semibold">Trims</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {vehicles.map((v) => (
              <tr key={v.generation_id}>
                <td className="px-4 py-2.5 font-medium text-[var(--color-text-primary)]">
                  {v.make_name} {v.model_name}
                  <span className="block text-[11px] font-normal text-[var(--color-text-muted)]">{v.generation_label}</span>
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--color-text-secondary)]">{v.generation_slug}</td>
                <td className="px-4 py-2.5 font-mono text-[11px]">{v.year_from}–{v.year_to ?? "Now"}</td>
                <td className="px-4 py-2.5">{v.demand_profile}</td>
                <td className="px-4 py-2.5 text-[var(--color-text-muted)]">
                  {v.variants.map((t) => t.trim_name).join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
