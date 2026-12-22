import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  ProductVehicleFitment,
  VehicleFlatOption,
  VehicleGeneration,
} from "@/lib/fitment/types";
import {
  SEED_FITMENTS,
  SEED_VEHICLE_GENERATIONS,
  SEED_VEHICLE_MAKES,
  SEED_VEHICLE_MODELS,
  SEED_VEHICLE_VARIANTS,
} from "@/lib/seed/vehicles-data";
import {
  buildErrorReportCsv,
  buildFitmentExportCsv,
  parseFitmentCsv,
} from "@/lib/fitment/csv";
import { localListProducts } from "@/lib/db/local-store";

interface FitmentStoreState {
  fitments: ProductVehicleFitment[];
}

const DATA_DIR = path.join(process.cwd(), ".local-data");
const FITMENT_FILE = path.join(DATA_DIR, "fitments.json");

function readFitmentState(): FitmentStoreState {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FITMENT_FILE)) {
    const init: FitmentStoreState = { fitments: structuredClone(SEED_FITMENTS) };
    fs.writeFileSync(FITMENT_FILE, JSON.stringify(init, null, 2), "utf8");
    return init;
  }
  return JSON.parse(fs.readFileSync(FITMENT_FILE, "utf8")) as FitmentStoreState;
}

function writeFitmentState(state: FitmentStoreState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FITMENT_FILE, JSON.stringify(state, null, 2), "utf8");
}

export function listVehicleFlatOptions(): VehicleFlatOption[] {
  return SEED_VEHICLE_GENERATIONS.map((gen) => {
    const model = SEED_VEHICLE_MODELS.find((m) => m.id === gen.model_id)!;
    const make = SEED_VEHICLE_MAKES.find((mk) => mk.id === model.make_id)!;
    const variants = SEED_VEHICLE_VARIANTS.filter((v) => v.generation_id === gen.id).map((v) => ({
      id: v.id,
      trim_name: v.trim_name,
      fuel_type: v.fuel_type,
      transmission: v.transmission,
    }));

    return {
      generation_id: gen.id,
      make_name: make.name,
      make_slug: make.slug,
      model_name: model.name,
      model_slug: model.slug,
      body_style: model.body_style,
      demand_profile: model.demand_profile,
      generation_label: gen.label,
      generation_slug: gen.slug,
      year_from: gen.year_from,
      year_to: gen.year_to,
      variants,
    };
  });
}

export function getGenerationById(genId: string): VehicleGeneration | null {
  return SEED_VEHICLE_GENERATIONS.find((g) => g.id === genId) ?? null;
}

export function getVariantById(variantId: string) {
  return SEED_VEHICLE_VARIANTS.find((v) => v.id === variantId) ?? null;
}

export function getVehicleSummary(genId: string, variantId: string | null) {
  const opt = listVehicleFlatOptions().find((o) => o.generation_id === genId);
  if (!opt) return null;
  const variant = variantId ? opt.variants.find((v) => v.id === variantId) ?? null : null;
  return { opt, variant };
}

export function listAllFitments(): ProductVehicleFitment[] {
  return readFitmentState().fitments;
}

export function getFitmentsForProduct(productId: string): ProductVehicleFitment[] {
  return readFitmentState().fitments.filter((f) => f.product_id === productId);
}

export function exportFitmentsAsCsv(): string {
  const products = localListProducts({ includeDrafts: true });
  const fitments = readFitmentState().fitments;
  const prodSlugById = new Map(products.map((p) => [p.id, p.slug]));
  const genSlugById = new Map(SEED_VEHICLE_GENERATIONS.map((g) => [g.id, g.slug]));

  const rows = fitments
    .map((f) => ({
      product_slug: prodSlugById.get(f.product_id) ?? "",
      generation_slug: genSlugById.get(f.generation_id) ?? "",
      compatibility_status: f.compatibility_status,
      fitment_notes: f.fitment_notes,
      requires_drilling: f.requires_drilling,
    }))
    .filter((r) => r.product_slug && r.generation_slug);

  return buildFitmentExportCsv(rows);
}

export function importFitmentsFromCsv(csvText: string, adminEmail: string) {
  const products = localListProducts({ includeDrafts: true });
  const prodIdBySlug = new Map(products.map((p) => [p.slug, p.id]));
  const genIdBySlug = new Map(SEED_VEHICLE_GENERATIONS.map((g) => [g.slug, g.id]));

  const parsed = parseFitmentCsv({
    csvText,
    knownProductSlugs: new Set(prodIdBySlug.keys()),
    knownGenerationSlugs: new Set(genIdBySlug.keys()),
  });

  const state = readFitmentState();
  const nowIso = new Date().toISOString();

  for (const row of parsed.valid_rows) {
    const productId = prodIdBySlug.get(row.product_slug)!;
    const generationId = genIdBySlug.get(row.generation_slug)!;
    const existingIdx = state.fitments.findIndex(
      (f) =>
        f.product_id === productId &&
        f.generation_id === generationId &&
        f.variant_id === null,
    );

    const record: ProductVehicleFitment = {
      id: existingIdx >= 0 ? state.fitments[existingIdx]!.id : `fit-${crypto.randomUUID().slice(0, 8)}`,
      product_id: productId,
      generation_id: generationId,
      variant_id: null,
      compatibility_status: row.compatibility_status,
      fitment_notes: row.fitment_notes,
      requires_drilling: row.requires_drilling,
      verified_by: row.compatibility_status === "verified" ? adminEmail : null,
      verified_at: row.compatibility_status === "verified" ? nowIso : null,
    };

    if (existingIdx >= 0) {
      state.fitments[existingIdx] = record;
    } else {
      state.fitments.push(record);
    }
  }

  writeFitmentState(state);

  return {
    total_rows: parsed.total_rows,
    succeeded_rows: parsed.valid_rows.length,
    failed_rows: parsed.errors.length,
    errors: parsed.errors,
    error_report_csv: parsed.errors.length > 0 ? buildErrorReportCsv(parsed.errors) : "",
  };
}
