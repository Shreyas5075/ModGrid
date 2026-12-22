import type {
  ProductVehicleFitment,
  VehicleGeneration,
  VehicleMake,
  VehicleModel,
  VehicleVariant,
} from "@/lib/fitment/types";
import { slugify } from "@/lib/utils";

interface RawVehicleSeed {
  make: string;
  model: string;
  body: string;
  demand: "Best-Seller" | "High-Mod" | "Both";
  generations: Array<{
    slug: string;
    label: string;
    from: number;
    to: number | null;
    facelift?: string;
    trims: Array<{ name: string; fuel: string; tx: string }>;
  }>;
}

/**
 * Full 40-vehicle Indian market roster (FY2025-26 best sellers + cult mod-friendly platforms).
 * Note: Exact trim/facelift boundaries must be verified physically against OEM brochures before live guarantee activation.
 */
const RAW_40_VEHICLES: RawVehicleSeed[] = [
  // Maruti Suzuki (10)
  {
    make: "Maruti Suzuki", model: "Dzire", body: "Compact Sedan", demand: "Best-Seller",
    generations: [
      { slug: "maruti-dzire-gen4", label: "4th Gen", from: 2024, to: null, trims: [{ name: "LXi", fuel: "Petrol", tx: "MT" }, { name: "VXi", fuel: "Petrol/CNG", tx: "MT/AMT" }, { name: "ZXi", fuel: "Petrol/CNG", tx: "MT/AMT" }, { name: "ZXi+", fuel: "Petrol", tx: "MT/AMT" }] },
      { slug: "maruti-dzire-gen3", label: "3rd Gen", from: 2017, to: 2024, trims: [{ name: "LXi", fuel: "Petrol", tx: "MT" }, { name: "VXi", fuel: "Petrol/CNG", tx: "MT/AMT" }, { name: "ZXi+", fuel: "Petrol", tx: "MT/AMT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Swift", body: "Hatchback", demand: "Both",
    generations: [
      { slug: "maruti-swift-gen4", label: "4th Gen", from: 2024, to: null, trims: [{ name: "LXi", fuel: "Petrol", tx: "MT" }, { name: "VXi", fuel: "Petrol/CNG", tx: "MT/AMT" }, { name: "ZXi", fuel: "Petrol", tx: "MT/AMT" }, { name: "ZXi+", fuel: "Petrol", tx: "MT/AMT" }] },
      { slug: "maruti-swift-gen3", label: "3rd Gen", from: 2018, to: 2024, trims: [{ name: "LXi", fuel: "Petrol", tx: "MT" }, { name: "VXi", fuel: "Petrol", tx: "MT/AMT" }, { name: "ZXi+", fuel: "Petrol", tx: "MT/AMT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Wagon R", body: "Hatchback", demand: "Best-Seller",
    generations: [
      { slug: "maruti-wagonr-gen3", label: "3rd Gen", from: 2019, to: null, trims: [{ name: "LXi", fuel: "Petrol/CNG", tx: "MT" }, { name: "VXi", fuel: "Petrol/CNG", tx: "MT/AMT" }, { name: "ZXi+", fuel: "Petrol", tx: "MT/AMT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Ertiga", body: "MPV", demand: "Best-Seller",
    generations: [
      { slug: "maruti-ertiga-gen2", label: "2nd Gen", from: 2018, to: null, trims: [{ name: "VXi", fuel: "Petrol/CNG", tx: "MT/AT" }, { name: "ZXi", fuel: "Petrol/CNG", tx: "MT/AT" }, { name: "ZXi+", fuel: "Petrol", tx: "MT/AT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Brezza", body: "Sub-4m SUV", demand: "Both",
    generations: [
      { slug: "maruti-brezza-gen2", label: "2nd Gen", from: 2022, to: null, trims: [{ name: "LXi", fuel: "Petrol/CNG", tx: "MT" }, { name: "VXi", fuel: "Petrol/CNG", tx: "MT/AT" }, { name: "ZXi+", fuel: "Petrol", tx: "MT/AT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Fronx", body: "Crossover SUV", demand: "Both",
    generations: [
      { slug: "maruti-fronx-gen1", label: "1st Gen", from: 2023, to: null, trims: [{ name: "Sigma", fuel: "1.2L Petrol", tx: "MT" }, { name: "Delta+", fuel: "1.2L / 1.0T", tx: "MT/AMT" }, { name: "Alpha", fuel: "1.0L Turbo", tx: "MT/AT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Baleno", body: "Premium Hatch", demand: "Both",
    generations: [
      { slug: "maruti-baleno-gen2", label: "2nd Gen", from: 2022, to: null, trims: [{ name: "Sigma", fuel: "Petrol", tx: "MT" }, { name: "Delta", fuel: "Petrol/CNG", tx: "MT/AMT" }, { name: "Alpha", fuel: "Petrol", tx: "MT/AMT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Grand Vitara", body: "Midsize SUV", demand: "Best-Seller",
    generations: [
      { slug: "maruti-grand-vitara-gen1", label: "1st Gen", from: 2022, to: null, trims: [{ name: "Sigma", fuel: "Mild Hybrid", tx: "MT" }, { name: "Zeta", fuel: "Mild/Strong Hybrid", tx: "MT/AT" }, { name: "Alpha+", fuel: "Strong Hybrid", tx: "e-CVT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Jimny", body: "Lifestyle 4x4", demand: "High-Mod",
    generations: [
      { slug: "maruti-jimny-5door", label: "5-Door", from: 2023, to: null, trims: [{ name: "Zeta", fuel: "Petrol 4x4", tx: "MT/AT" }, { name: "Alpha", fuel: "Petrol 4x4", tx: "MT/AT" }] },
    ],
  },
  {
    make: "Maruti Suzuki", model: "Ignis", body: "Hatchback", demand: "High-Mod",
    generations: [
      { slug: "maruti-ignis-gen1", label: "1st Gen", from: 2017, to: null, trims: [{ name: "Sigma", fuel: "Petrol", tx: "MT" }, { name: "Zeta", fuel: "Petrol", tx: "MT/AMT" }, { name: "Alpha", fuel: "Petrol", tx: "MT/AMT" }] },
    ],
  },
  // Hyundai (6)
  {
    make: "Hyundai", model: "Creta", body: "Midsize SUV", demand: "Both",
    generations: [
      { slug: "hyundai-creta-gen2-fl", label: "2nd Gen Facelift", from: 2024, to: null, facelift: "2024 Facelift", trims: [{ name: "EX", fuel: "Petrol/Diesel", tx: "MT" }, { name: "S(O)", fuel: "Petrol/Diesel", tx: "MT/IVT/AT" }, { name: "SX(O)", fuel: "Petrol/Diesel", tx: "IVT/DCT/AT" }, { name: "N Line N10", fuel: "1.5T Petrol", tx: "MT/DCT" }] },
      { slug: "hyundai-creta-gen2-pre", label: "2nd Gen Pre-Facelift", from: 2020, to: 2023, facelift: "Pre-Facelift", trims: [{ name: "E", fuel: "Petrol/Diesel", tx: "MT" }, { name: "SX", fuel: "Petrol/Diesel", tx: "MT/IVT/AT" }, { name: "SX(O)", fuel: "Turbo/Diesel", tx: "DCT/AT" }] },
    ],
  },
  {
    make: "Hyundai", model: "Venue", body: "Sub-4m SUV", demand: "Both",
    generations: [
      { slug: "hyundai-venue-gen2", label: "2nd Gen", from: 2025, to: null, trims: [{ name: "S+", fuel: "Petrol", tx: "MT" }, { name: "SX", fuel: "Turbo/Diesel", tx: "MT/DCT" }, { name: "N Line", fuel: "1.0T Petrol", tx: "DCT" }] },
      { slug: "hyundai-venue-gen1-fl", label: "1st Gen Facelift", from: 2022, to: 2025, trims: [{ name: "S", fuel: "Petrol", tx: "MT" }, { name: "SX(O)", fuel: "Turbo/Diesel", tx: "DCT/MT" }] },
    ],
  },
  {
    make: "Hyundai", model: "i20 / i20 N Line", body: "Premium Hatch", demand: "High-Mod",
    generations: [
      { slug: "hyundai-i20-gen3-fl", label: "3rd Gen Facelift", from: 2023, to: null, trims: [{ name: "Sportz", fuel: "Petrol", tx: "MT/IVT" }, { name: "Asta(O)", fuel: "Petrol", tx: "MT/IVT" }, { name: "N Line N8", fuel: "1.0T Petrol", tx: "MT/DCT" }] },
    ],
  },
  {
    make: "Hyundai", model: "Exter", body: "Micro SUV", demand: "Best-Seller",
    generations: [
      { slug: "hyundai-exter-gen1", label: "1st Gen", from: 2023, to: null, trims: [{ name: "S", fuel: "Petrol/CNG", tx: "MT/AMT" }, { name: "SX(O)", fuel: "Petrol", tx: "MT/AMT" }] },
    ],
  },
  {
    make: "Hyundai", model: "Verna", body: "Midsize Sedan", demand: "High-Mod",
    generations: [
      { slug: "hyundai-verna-gen6", label: "6th Gen", from: 2023, to: null, trims: [{ name: "SX", fuel: "1.5 NA / 1.5T", tx: "MT/IVT/DCT" }, { name: "SX(O)", fuel: "1.5T Petrol", tx: "MT/DCT" }] },
    ],
  },
  {
    make: "Hyundai", model: "Grand i10 Nios", body: "Hatchback", demand: "Best-Seller",
    generations: [
      { slug: "hyundai-nios-fl", label: "Facelift", from: 2023, to: null, trims: [{ name: "Magna", fuel: "Petrol/CNG", tx: "MT/AMT" }, { name: "Asta", fuel: "Petrol", tx: "MT/AMT" }] },
    ],
  },
  // Tata Motors (6)
  {
    make: "Tata", model: "Nexon", body: "Sub-4m SUV", demand: "Both",
    generations: [
      { slug: "tata-nexon-fl", label: "Facelift (ICE/EV)", from: 2023, to: null, facelift: "2023 Facelift", trims: [{ name: "Smart", fuel: "Petrol", tx: "MT" }, { name: "Pure", fuel: "Petrol/Diesel/CNG", tx: "MT/AMT" }, { name: "Creative", fuel: "Petrol/EV", tx: "DCT/AT" }, { name: "Fearless+", fuel: "Petrol/Diesel/EV", tx: "DCA/AT" }] },
    ],
  },
  {
    make: "Tata", model: "Punch", body: "Micro SUV", demand: "Both",
    generations: [
      { slug: "tata-punch-gen1", label: "1st Gen (ICE/EV)", from: 2021, to: null, trims: [{ name: "Pure", fuel: "Petrol/CNG", tx: "MT" }, { name: "Adventure", fuel: "Petrol/EV", tx: "MT/AMT" }, { name: "Creative", fuel: "Petrol/EV", tx: "AMT/AT" }] },
    ],
  },
  {
    make: "Tata", model: "Altroz", body: "Premium Hatch", demand: "High-Mod",
    generations: [
      { slug: "tata-altroz-fl", label: "Facelift & Racer", from: 2025, to: null, trims: [{ name: "Creative", fuel: "Petrol/CNG/Diesel", tx: "MT/DCA" }, { name: "Racer R3", fuel: "1.2T Petrol", tx: "MT" }] },
      { slug: "tata-altroz-gen1", label: "Pre-Facelift", from: 2020, to: 2025, trims: [{ name: "XM+", fuel: "Petrol/Diesel", tx: "MT" }, { name: "XZ+", fuel: "Petrol/CNG", tx: "MT/DCA" }] },
    ],
  },
  {
    make: "Tata", model: "Curvv", body: "Coupe SUV", demand: "Both",
    generations: [
      { slug: "tata-curvv-gen1", label: "1st Gen (ICE/EV)", from: 2024, to: null, trims: [{ name: "Pure+", fuel: "Petrol/Diesel", tx: "MT/DCA" }, { name: "Accomplished", fuel: "Hyperion/EV", tx: "DCA/AT" }] },
    ],
  },
  {
    make: "Tata", model: "Harrier", body: "Midsize SUV", demand: "Both",
    generations: [
      { slug: "tata-harrier-fl", label: "Facelift & EV", from: 2023, to: null, trims: [{ name: "Pure", fuel: "Diesel", tx: "MT/AT" }, { name: "Fearless+", fuel: "Diesel/EV", tx: "AT" }] },
    ],
  },
  {
    make: "Tata", model: "Safari", body: "3-Row SUV", demand: "Best-Seller",
    generations: [
      { slug: "tata-safari-fl", label: "Facelift", from: 2023, to: null, trims: [{ name: "Adventure", fuel: "Diesel", tx: "MT/AT" }, { name: "Accomplished", fuel: "Diesel", tx: "AT" }] },
    ],
  },
  // Mahindra (7)
  {
    make: "Mahindra", model: "Thar (3-Door)", body: "Lifestyle 4x4", demand: "High-Mod",
    generations: [
      { slug: "mahindra-thar-3door", label: "2nd Gen 3-Door", from: 2020, to: null, trims: [{ name: "AX(O)", fuel: "Diesel/Petrol 4WD", tx: "MT" }, { name: "LX RWD", fuel: "Diesel/Petrol", tx: "MT/AT" }, { name: "LX 4WD Hard Top", fuel: "Diesel/Petrol", tx: "MT/AT" }] },
    ],
  },
  {
    make: "Mahindra", model: "Thar Roxx (5-Door)", body: "Lifestyle 4x4", demand: "Both",
    generations: [
      { slug: "mahindra-thar-roxx", label: "5-Door", from: 2024, to: null, trims: [{ name: "MX3", fuel: "Diesel/Petrol", tx: "MT/AT" }, { name: "AX5L", fuel: "Diesel 4WD", tx: "AT" }, { name: "AX7L", fuel: "Diesel 4WD", tx: "MT/AT" }] },
    ],
  },
  {
    make: "Mahindra", model: "Scorpio-N", body: "Midsize SUV", demand: "Both",
    generations: [
      { slug: "mahindra-scorpion-gen1", label: "1st Gen", from: 2022, to: null, trims: [{ name: "Z4", fuel: "Diesel/Petrol", tx: "MT/AT" }, { name: "Z8L 4XPLOR", fuel: "Diesel 4WD", tx: "MT/AT" }] },
    ],
  },
  {
    make: "Mahindra", model: "Scorpio Classic", body: "Rugged SUV", demand: "Both",
    generations: [
      { slug: "mahindra-scorpio-classic", label: "Classic", from: 2022, to: null, trims: [{ name: "S", fuel: "Diesel", tx: "MT" }, { name: "S11", fuel: "Diesel", tx: "MT" }] },
    ],
  },
  {
    make: "Mahindra", model: "XUV 3XO", body: "Sub-4m SUV", demand: "Both",
    generations: [
      { slug: "mahindra-xuv-3xo", label: "1st Gen", from: 2024, to: null, trims: [{ name: "MX3", fuel: "1.2T Petrol", tx: "MT/AT" }, { name: "AX5", fuel: "Turbo/Diesel", tx: "MT/AT" }, { name: "AX7L", fuel: "1.2TGDi", tx: "MT/AT" }] },
    ],
  },
  {
    make: "Mahindra", model: "XUV700", body: "3-Row SUV", demand: "Both",
    generations: [
      { slug: "mahindra-xuv700-gen1", label: "1st Gen", from: 2021, to: null, trims: [{ name: "AX5", fuel: "Petrol/Diesel", tx: "MT/AT" }, { name: "AX7L AWD", fuel: "Diesel", tx: "AT" }] },
    ],
  },
  {
    make: "Mahindra", model: "BE 6", body: "Born-EV SUV", demand: "High-Mod",
    generations: [
      { slug: "mahindra-be6-gen1", label: "1st Gen", from: 2025, to: null, trims: [{ name: "Pack One", fuel: "EV", tx: "AT" }, { name: "Pack Three", fuel: "EV 79kWh", tx: "AT" }] },
    ],
  },
  // Kia (3)
  {
    make: "Kia", model: "Seltos", body: "Midsize SUV", demand: "Both",
    generations: [
      { slug: "kia-seltos-gen2", label: "2nd Gen", from: 2025, to: null, trims: [{ name: "HTX", fuel: "Petrol/Diesel", tx: "MT/IVT/AT" }, { name: "GTX+", fuel: "1.5T/Diesel", tx: "DCT/AT" }] },
      { slug: "kia-seltos-gen1", label: "1st Gen", from: 2019, to: 2025, trims: [{ name: "HTK+", fuel: "Petrol/Diesel", tx: "MT/iMT" }, { name: "X-Line", fuel: "1.5T/Diesel", tx: "DCT/AT" }] },
    ],
  },
  {
    make: "Kia", model: "Sonet", body: "Sub-4m SUV", demand: "Both",
    generations: [
      { slug: "kia-sonet-fl", label: "Facelift", from: 2024, to: null, trims: [{ name: "HTX", fuel: "Turbo/Diesel", tx: "iMT/DCT/AT" }, { name: "GTX+", fuel: "Turbo/Diesel", tx: "DCT/AT" }] },
    ],
  },
  {
    make: "Kia", model: "Syros", body: "Compact SUV", demand: "Best-Seller",
    generations: [
      { slug: "kia-syros-gen1", label: "1st Gen", from: 2025, to: null, trims: [{ name: "HTK", fuel: "Turbo/Diesel", tx: "MT" }, { name: "HTX+(O)", fuel: "Turbo/Diesel", tx: "DCT/AT" }] },
    ],
  },
  // Toyota (3)
  {
    make: "Toyota", model: "Fortuner / Legender", body: "Full-Size SUV", demand: "High-Mod",
    generations: [
      { slug: "toyota-fortuner-gen2-fl", label: "2nd Gen Facelift", from: 2021, to: null, trims: [{ name: "4x2 Diesel", fuel: "Diesel", tx: "MT/AT" }, { name: "Legender 4x4", fuel: "Diesel", tx: "AT" }, { name: "GR-S", fuel: "Diesel 4x4", tx: "AT" }] },
    ],
  },
  {
    make: "Toyota", model: "Innova Hycross", body: "Premium MPV", demand: "Best-Seller",
    generations: [
      { slug: "toyota-innova-hycross", label: "1st Gen", from: 2022, to: null, trims: [{ name: "GX(O)", fuel: "Petrol", tx: "CVT" }, { name: "VX 7-Seat", fuel: "Strong Hybrid", tx: "e-CVT" }, { name: "ZX(O) 7-Seat", fuel: "Strong Hybrid", tx: "e-CVT" }] },
    ],
  },
  {
    make: "Toyota", model: "Urban Cruiser Hyryder", body: "Midsize SUV", demand: "Best-Seller",
    generations: [
      { slug: "toyota-hyryder-gen1", label: "1st Gen", from: 2022, to: null, trims: [{ name: "S", fuel: "Mild/Strong Hybrid", tx: "MT/e-CVT" }, { name: "V", fuel: "Strong Hybrid / AWD", tx: "e-CVT/MT" }] },
    ],
  },
  // VW & Skoda (4)
  {
    make: "Volkswagen", model: "Polo", body: "Enthusiast Hatch", demand: "High-Mod",
    generations: [
      { slug: "vw-polo-mk5", label: "Mk5 (TSI/TDI/GT)", from: 2010, to: 2022, trims: [{ name: "Highline+", fuel: "1.0L TSI", tx: "MT/AT" }, { name: "GT TSI", fuel: "1.2/1.0 TSI", tx: "DSG/AT" }, { name: "GT TDI", fuel: "1.5L Diesel", tx: "MT" }] },
    ],
  },
  {
    make: "Volkswagen", model: "Virtus", body: "Perf. Sedan", demand: "High-Mod",
    generations: [
      { slug: "vw-virtus-gen1", label: "1st Gen", from: 2022, to: null, trims: [{ name: "Highline", fuel: "1.0L TSI", tx: "MT/AT" }, { name: "GT Plus", fuel: "1.5L TSI EVO", tx: "MT/DSG" }] },
    ],
  },
  {
    make: "Skoda", model: "Slavia", body: "Perf. Sedan", demand: "High-Mod",
    generations: [
      { slug: "skoda-slavia-gen1", label: "1st Gen", from: 2022, to: null, trims: [{ name: "Signature", fuel: "1.0L TSI", tx: "MT/AT" }, { name: "Sportline", fuel: "1.5L TSI", tx: "DSG" }, { name: "Prestige", fuel: "1.5L TSI", tx: "MT/DSG" }] },
    ],
  },
  {
    make: "Skoda", model: "Kylaq", body: "Sub-4m SUV", demand: "Both",
    generations: [
      { slug: "skoda-kylaq-gen1", label: "1st Gen", from: 2025, to: null, trims: [{ name: "Signature+", fuel: "1.0L TSI", tx: "MT/AT" }, { name: "Sportline", fuel: "1.0L TSI", tx: "AT" }, { name: "Prestige", fuel: "1.0L TSI", tx: "MT/AT" }] },
    ],
  },
  // Honda (1)
  {
    make: "Honda", model: "City", body: "Midsize Sedan", demand: "High-Mod",
    generations: [
      { slug: "honda-city-gen5", label: "5th Gen", from: 2020, to: null, trims: [{ name: "V", fuel: "1.5 i-VTEC", tx: "MT/CVT" }, { name: "ZX", fuel: "1.5 i-VTEC / e:HEV", tx: "CVT/e-CVT" }] },
      { slug: "honda-city-gen4", label: "4th Gen", from: 2014, to: 2023, trims: [{ name: "V", fuel: "1.5 i-VTEC", tx: "MT" }, { name: "VX", fuel: "1.5 i-VTEC", tx: "MT/CVT" }] },
    ],
  },
];

export const SEED_VEHICLE_MAKES: VehicleMake[] = [];
export const SEED_VEHICLE_MODELS: VehicleModel[] = [];
export const SEED_VEHICLE_GENERATIONS: VehicleGeneration[] = [];
export const SEED_VEHICLE_VARIANTS: VehicleVariant[] = [];

const makeMap = new Map<string, string>();
let variantIdx = 1;

for (const entry of RAW_40_VEHICLES) {
  let makeId = makeMap.get(entry.make);
  if (!makeId) {
    makeId = `make-${slugify(entry.make)}`;
    makeMap.set(entry.make, makeId);
    SEED_VEHICLE_MAKES.push({ id: makeId, name: entry.make, slug: slugify(entry.make) });
  }

  const modelId = `model-${slugify(`${entry.make}-${entry.model}`)}`;
  SEED_VEHICLE_MODELS.push({
    id: modelId,
    make_id: makeId,
    name: entry.model,
    slug: slugify(`${entry.make}-${entry.model}`),
    body_style: entry.body,
    demand_profile: entry.demand,
  });

  for (const gen of entry.generations) {
    const genId = `gen-${gen.slug}`;
    SEED_VEHICLE_GENERATIONS.push({
      id: genId,
      model_id: modelId,
      label: gen.label,
      slug: gen.slug,
      year_from: gen.from,
      year_to: gen.to,
      facelift_tag: gen.facelift ?? null,
    });

    for (const trim of gen.trims) {
      SEED_VEHICLE_VARIANTS.push({
        id: `var-veh-${variantIdx++}`,
        generation_id: genId,
        trim_name: trim.name,
        fuel_type: trim.fuel,
        transmission: trim.tx,
        year_from: gen.from,
        year_to: gen.to,
      });
    }
  }
}

const VERIFIED_AT = "2026-12-01T10:00:00.000Z";

function fit(
  id: string,
  productId: string,
  genSlug: string,
  status: "verified" | "unverified" | "incompatible" = "verified",
  notes = "",
  requiresDrilling = false,
): ProductVehicleFitment {
  return {
    id,
    product_id: productId,
    generation_id: `gen-${genSlug}`,
    variant_id: null,
    compatibility_status: status,
    fitment_notes: notes,
    requires_drilling: requiresDrilling,
    verified_by: status === "verified" ? "admin-seed" : null,
    verified_at: status === "verified" ? VERIFIED_AT : null,
  };
}

/**
 * Product-to-vehicle seed links.
 * Deliberately leaves prod-25 (scuff plates) unlinked so "Fitment not verified" + guarantee exclusion can be tested!
 */
export const SEED_FITMENTS: ProductVehicleFitment[] = [
  // Swift Gen 4 hero parts
  fit("fit-01", "prod-01", "maruti-swift-gen4", "verified", "Zero drilling; 3M VHB pre-applied."),
  fit("fit-02", "prod-01", "maruti-swift-gen3", "incompatible", "Tailgate lip profile changed on 2024 Gen 4."),
  fit("fit-03", "prod-06", "maruti-swift-gen4", "verified", "Locks into factory driver floor hooks."),
  fit("fit-04", "prod-23", "maruti-swift-gen4", "verified", "Manual transmission 3-pedal set only."),
  fit("fit-05", "prod-23", "maruti-swift-gen3", "verified", "Manual transmission 3-pedal set only."),
  fit("fit-06", "prod-23", "vw-polo-mk5", "verified", "MT variants only."),
  fit("fit-07", "prod-23", "honda-city-gen5", "verified", "MT variants only."),
  // Creta Facelift 2024+ hero parts
  fit("fit-08", "prod-02", "hyundai-creta-gen2-fl", "verified", "Facelift bumper only. Uses clips + 2 lower screws.", true),
  fit("fit-09", "prod-02", "hyundai-creta-gen2-pre", "incompatible", "Does NOT fit 2020–2023 pre-facelift bumper."),
  fit("fit-10", "prod-07", "hyundai-creta-gen2-fl", "verified", "Exact 2024+ facelift floorpan."),
  fit("fit-11", "prod-11", "hyundai-creta-gen2-fl", "verified", "Side-airbag breakaway seam compatible."),
  fit("fit-12", "prod-11", "hyundai-creta-gen2-pre", "unverified", "Seat bolster contours awaiting physical check."),
  // Thar 3-Door hero parts
  fit("fit-13", "prod-04", "mahindra-thar-3door", "verified", "Fits 3-door exposed hinges."),
  fit("fit-14", "prod-04", "mahindra-thar-roxx", "incompatible", "5-door hinge kit differs on Thar Roxx."),
  fit("fit-15", "prod-08", "mahindra-thar-3door", "verified", "Includes coil grass top layer."),
  fit("fit-16", "prod-18", "mahindra-thar-3door", "verified", "Requires A-pillar bracket + opaque road cover.", true),
  fit("fit-17", "prod-18", "mahindra-thar-roxx", "verified", "Requires bracket; keep covered on public roads.", true),
  fit("fit-18", "prod-26", "mahindra-thar-3door", "verified", "Bolts onto factory firewall studs."),
  fit("fit-19", "prod-26", "maruti-jimny-5door", "verified", "Compatible with MT & AT Jimny 5-Door."),
  // VW / Skoda / Nexon / Punch / Hycross
  fit("fit-20", "prod-03", "vw-virtus-gen1", "verified", "Pre-cut 6-pc chrome blackout set."),
  fit("fit-21", "prod-03", "skoda-slavia-gen1", "verified", "Shared MQB-A0-IN door beltline."),
  fit("fit-22", "prod-05", "tata-nexon-fl", "verified", "Smoked polycarbonate rain guards."),
  fit("fit-23", "prod-09", "tata-nexon-fl", "verified", "Exact boot cargo contour."),
  fit("fit-24", "prod-10", "toyota-innova-hycross", "verified", "7-seat captain-chair layout only."),
  fit("fit-25", "prod-13", "tata-punch-gen1", "verified", "Drop-in console cupholder fit."),
  fit("fit-26", "prod-15", "hyundai-creta-gen2-fl", "verified", "Requires wiring relay + beam aiming.", true),
  fit("fit-27", "prod-15", "maruti-swift-gen4", "verified", "3-inch bracket included.", true),
  fit("fit-28", "prod-15", "mahindra-thar-3door", "verified", "Direct fog housing swap.", true),
  fit("fit-29", "prod-15", "vw-virtus-gen1", "verified", "Confirm fog socket polarity during install.", true),
  fit("fit-30", "prod-24", "vw-polo-mk5", "verified", "Anti-glare fascia overlay."),
  fit("fit-31", "prod-24", "vw-virtus-gen1", "verified", "Fits 10-inch infotainment console surround."),
  // Expanded popular Indian car coverage (stays clear of prod-25 so unverified testing holds!)
  fit("fit-32", "prod-03", "skoda-kylaq-gen1", "verified", "MQB-A0-IN door beltline overlay."),
  fit("fit-33", "prod-03", "vw-polo-mk5", "verified", "Cut-to-length glossy stealth trim kit."),
  fit("fit-34", "prod-03", "honda-city-gen5", "verified", "6-piece stainless blackout trim."),
  fit("fit-35", "prod-03", "hyundai-verna-gen6", "verified", "Reversible satin/gloss beltline kit."),
  fit("fit-36", "prod-05", "tata-punch-gen1", "verified", "4-piece smoked rain deflectors."),
  fit("fit-37", "prod-05", "hyundai-creta-gen2-fl", "verified", "Monsoon-grade polycarbonate fit."),
  fit("fit-38", "prod-05", "maruti-swift-gen4", "verified", "Fits Gen 4 window channel flush."),
  fit("fit-39", "prod-05", "maruti-brezza-gen2", "verified", "Fits 2022+ Brezza doors."),
  fit("fit-40", "prod-05", "maruti-fronx-gen1", "verified", "Follows coupe roofline cleanly."),
  fit("fit-41", "prod-05", "mahindra-xuv-3xo", "verified", "Zero A-pillar blindspot."),
  fit("fit-42", "prod-05", "kia-sonet-fl", "verified", "Fits 2024+ facelift Sonet."),
  fit("fit-43", "prod-05", "kia-seltos-gen2", "verified", "Flush 3M tape mount."),
  fit("fit-44", "prod-01", "maruti-baleno-gen2", "verified", "Tailgate contour trim verified."),
  fit("fit-45", "prod-01", "maruti-fronx-gen1", "verified", "Sporty low-profile lip fit."),
  fit("fit-46", "prod-01", "hyundai-i20-gen3-fl", "verified", "OEM-width gloss lip spoiler."),
  fit("fit-47", "prod-01", "tata-altroz-fl", "verified", "Hatchback upper boot-lid accent."),
  fit("fit-48", "prod-06", "maruti-swift-gen3", "verified", "Cut to 2018–2024 Gen 3 floorpan."),
  fit("fit-49", "prod-06", "maruti-baleno-gen2", "verified", "Hook-anchored driver mat."),
  fit("fit-50", "prod-06", "maruti-dzire-gen4", "verified", "Shared Heartect front footwell."),
  fit("fit-51", "prod-06", "maruti-fronx-gen1", "verified", "All-weather monsoon liner."),
  fit("fit-52", "prod-07", "kia-seltos-gen2", "verified", "3D liner with dead-pedal cover."),
  fit("fit-53", "prod-07", "maruti-grand-vitara-gen1", "verified", "Hybrid vent-safe liner."),
  fit("fit-54", "prod-07", "toyota-hyryder-gen1", "verified", "Hybrid vent-safe liner."),
  fit("fit-55", "prod-07", "mahindra-xuv-3xo", "verified", "Front + rear spill tray."),
  fit("fit-56", "prod-07", "tata-harrier-fl", "verified", "Deep-ribbed all-weather liner."),
  fit("fit-57", "prod-08", "mahindra-thar-roxx", "verified", "5-door coil top extended set."),
  fit("fit-58", "prod-08", "mahindra-scorpion-gen1", "verified", "Heavy-duty SUV footwell mat."),
  fit("fit-59", "prod-08", "toyota-fortuner-gen2-fl", "verified", "Heavy-duty mud-ready mat."),
  fit("fit-60", "prod-11", "kia-seltos-gen2", "verified", "Airbag breakaway stitching."),
  fit("fit-61", "prod-11", "mahindra-xuv700-gen1", "verified", "Perforated coastal-breathable fit."),
  fit("fit-62", "prod-11", "tata-safari-fl", "verified", "Airbag-safe front bolster kit."),
  fit("fit-63", "prod-15", "mahindra-thar-roxx", "verified", "Bi-LED fog swap; beam aim req.", true),
  fit("fit-64", "prod-15", "mahindra-scorpion-gen1", "verified", "Direct fog pocket projector.", true),
  fit("fit-65", "prod-15", "toyota-fortuner-gen2-fl", "verified", "High-output rain cutoff.", true),
  fit("fit-66", "prod-18", "mahindra-scorpion-gen1", "verified", "Off-road trail use w/ covers.", true),
  fit("fit-67", "prod-18", "maruti-jimny-5door", "verified", "Keep covered on public roads.", true),
  fit("fit-68", "prod-23", "hyundai-i20-gen3-fl", "verified", "Manual transmission N Line / MT."),
  fit("fit-69", "prod-23", "vw-virtus-gen1", "verified", "1.0 / 1.5 TSI manual only."),
  fit("fit-70", "prod-23", "skoda-slavia-gen1", "verified", "1.0 / 1.5 TSI manual only."),
  fit("fit-71", "prod-23", "skoda-kylaq-gen1", "verified", "6-speed MT variant only."),
  fit("fit-72", "prod-26", "mahindra-thar-roxx", "verified", "Direct OEM stud bolt-on."),
];
