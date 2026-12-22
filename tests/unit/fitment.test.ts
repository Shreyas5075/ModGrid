import { describe, expect, it } from "vitest";
import { matchProductToVehicle, isYearInGenerationRange } from "@/lib/fitment/matcher";
import { parseFitmentCsv, buildErrorReportCsv } from "@/lib/fitment/csv";
import {
  SEED_VEHICLE_MODELS,
  SEED_VEHICLE_GENERATIONS,
  SEED_FITMENTS,
} from "@/lib/seed/vehicles-data";
import type { GarageVehicle, ProductVehicleFitment } from "@/lib/fitment/types";

const swiftGen4: GarageVehicle = {
  id: "g1",
  generation_id: "gen-maruti-swift-gen4",
  variant_id: null,
  year: 2024,
  nickname: "",
  is_primary: true,
  make_name: "Maruti Suzuki",
  model_name: "Swift",
  generation_label: "4th Gen",
  variant_name: null,
};

describe("Phase 2 fitment engine", () => {
  it("seeds exactly 40 distinct Indian market models", () => {
    expect(SEED_VEHICLE_MODELS.length).toBe(40);
    expect(SEED_VEHICLE_GENERATIONS.length).toBeGreaterThanOrEqual(40);
  });

  it("checks inclusive year ranges cleanly", () => {
    expect(isYearInGenerationRange(2024, { year_from: 2024, year_to: null })).toBe(true);
    expect(isYearInGenerationRange(2023, { year_from: 2024, year_to: null })).toBe(false);
    expect(isYearInGenerationRange(2023, { year_from: 2020, year_to: 2023 })).toBe(true);
    expect(isYearInGenerationRange(2024, { year_from: 2020, year_to: 2023 })).toBe(false);
  });

  it("exact variant match overrides generation-wide link", () => {
    const fitments: ProductVehicleFitment[] = [
      {
        id: "f1",
        product_id: "p1",
        generation_id: "gen-maruti-swift-gen4",
        variant_id: null,
        compatibility_status: "verified",
        fitment_notes: "Fits base trims",
        requires_drilling: false,
        verified_by: "admin",
        verified_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "f2",
        product_id: "p1",
        generation_id: "gen-maruti-swift-gen4",
        variant_id: "var-zxi-amt",
        compatibility_status: "incompatible",
        fitment_notes: "MT only",
        requires_drilling: false,
        verified_by: "admin",
        verified_at: "2026-12-01T00:00:00Z",
      },
    ];
    const amtCar: GarageVehicle = { ...swiftGen4, variant_id: "var-zxi-amt" };
    const result = matchProductToVehicle({ isUniversal: false, fitments, vehicle: amtCar });
    expect(result.status).toBe("does_not_fit");
    expect(result.guarantee_eligible).toBe(false);
  });

  it("returns unverified with guarantee excluded for unlinked non-universal products", () => {
    const result = matchProductToVehicle({
      isUniversal: false,
      fitments: [],
      vehicle: swiftGen4,
    });
    expect(result.status).toBe("unverified");
    expect(result.label).toBe("Fitment not verified");
    expect(result.guarantee_eligible).toBe(false);
  });

  it("supports multi-vehicle products from seed links", () => {
    const prod15Links = SEED_FITMENTS.filter((f) => f.product_id === "prod-15");
    expect(prod15Links.length).toBeGreaterThanOrEqual(4);
    const match = matchProductToVehicle({
      isUniversal: false,
      fitments: prod15Links,
      vehicle: swiftGen4,
    });
    expect(match.status).toBe("fits_with_notes");
    expect(match.guarantee_eligible).toBe(true);
  });

  it("CSV parser rejects bad rows and builds downloadable error report", () => {
    const csv = `product_slug,generation_slug,compatibility_status,fitment_notes,requires_drilling
oem-style-boot-lip-spoiler-swift,maruti-swift-gen4,verified,Clean fit,false
missing-product,maruti-swift-gen4,verified,Bad prod,false
oem-style-boot-lip-spoiler-swift,maruti-swift-gen4,verified,Duplicate,false
oem-style-boot-lip-spoiler-swift,hyundai-creta-gen2-fl,invalid_status,Bad enum,false`;

    const parsed = parseFitmentCsv({
      csvText: csv,
      knownProductSlugs: new Set(["oem-style-boot-lip-spoiler-swift"]),
      knownGenerationSlugs: new Set(["maruti-swift-gen4", "hyundai-creta-gen2-fl"]),
    });

    expect(parsed.total_rows).toBe(4);
    expect(parsed.valid_rows.length).toBe(1);
    expect(parsed.errors.length).toBe(3);

    const errCsv = buildErrorReportCsv(parsed.errors);
    expect(errCsv).toContain("Unknown product_slug");
    expect(errCsv).toContain("Duplicate fitment pair");
  });
});
