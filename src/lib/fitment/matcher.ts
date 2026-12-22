import type {
  FitmentMatchResult,
  GarageVehicle,
  ProductVehicleFitment,
  VehicleGeneration,
} from "@/lib/fitment/types";

export function isYearInGenerationRange(
  year: number,
  gen: Pick<VehicleGeneration, "year_from" | "year_to">,
): boolean {
  if (year < gen.year_from) return false;
  if (gen.year_to !== null && year > gen.year_to) return false;
  return true;
}

/**
 * Resolves compatibility of a product against a selected GarageVehicle.
 * Rules:
 * 1. Exact variant match overrides generation-wide link.
 * 2. Incompatible link explicitly shows "Does not fit".
 * 3. Verified link qualifies for "Fits or Free Return" guarantee.
 * 4. Universal products fit broadly but do NOT trigger custom-fit guarantee.
 * 5. Unlinked or unverified products show "Fitment not verified" (guarantee excluded).
 */
export function matchProductToVehicle(params: {
  isUniversal: boolean;
  fitments: ProductVehicleFitment[];
  vehicle: GarageVehicle | null;
  generation?: Pick<VehicleGeneration, "year_from" | "year_to"> | null;
}): FitmentMatchResult {
  const { isUniversal, fitments, vehicle, generation } = params;

  if (!vehicle) {
    return isUniversal
      ? {
          status: "universal",
          label: "Universal Fit",
          notes: "Designed to fit most Indian passenger vehicles.",
          requires_drilling: false,
          guarantee_eligible: false,
        }
      : {
          status: "unverified",
          label: "Select a car to check fit",
          notes: "Pick your car in My Garage to confirm compatibility.",
          requires_drilling: false,
          guarantee_eligible: false,
        };
  }

  // Year boundary guard if generation metadata supplied
  if (generation && !isYearInGenerationRange(vehicle.year, generation)) {
    return {
      status: "unverified",
      label: "Fitment not verified",
      notes: `Selected year (${vehicle.year}) falls outside the ${generation.year_from}–${generation.year_to ?? "Present"} generation window.`,
      requires_drilling: false,
      guarantee_eligible: false,
    };
  }

  const carLabel = `${vehicle.model_name} (${vehicle.year})`;

  // 1. Check exact variant match first
  const exactVariant = vehicle.variant_id
    ? fitments.find(
        (f) => f.generation_id === vehicle.generation_id && f.variant_id === vehicle.variant_id,
      )
    : undefined;

  // 2. Fallback to generation-wide match (variant_id === null)
  const genWide = fitments.find(
    (f) => f.generation_id === vehicle.generation_id && f.variant_id === null,
  );

  const link = exactVariant ?? genWide;

  if (link) {
    if (link.compatibility_status === "incompatible") {
      return {
        status: "does_not_fit",
        label: `Does not fit your ${carLabel}`,
        notes: link.fitment_notes || "Not compatible with this vehicle generation/trim.",
        requires_drilling: false,
        guarantee_eligible: false,
      };
    }

    if (link.compatibility_status === "verified" && link.verified_at) {
      const hasNotes = Boolean(link.fitment_notes || link.requires_drilling);
      return {
        status: hasNotes ? "fits_with_notes" : "fits",
        label: `Fits your ${carLabel}`,
        notes:
          link.fitment_notes ||
          (link.requires_drilling ? "Minor drilling required during installation." : "Direct bolt-on verified fit."),
        requires_drilling: link.requires_drilling,
        guarantee_eligible: true,
      };
    }

    return {
      status: "unverified",
      label: "Fitment not verified",
      notes: link.fitment_notes || "Awaiting physical verification — guarantee excluded.",
      requires_drilling: link.requires_drilling,
      guarantee_eligible: false,
    };
  }

  if (isUniversal) {
    return {
      status: "universal",
      label: `Universal fit (works with ${carLabel})`,
      notes: "Generic cabin/detailing accessory — custom-fit guarantee does not apply.",
      requires_drilling: false,
      guarantee_eligible: false,
    };
  }

  // If this product has verified fitments for OTHER cars, explicitly flag mismatch vs unverified
  const hasAnyVerified = fitments.some((f) => f.compatibility_status === "verified");
  if (hasAnyVerified) {
    return {
      status: "does_not_fit",
      label: `Does not fit your ${carLabel}`,
      notes: "Engineered for a different vehicle model or generation.",
      requires_drilling: false,
      guarantee_eligible: false,
    };
  }

  return {
    status: "unverified",
    label: "Fitment not verified",
    notes: "Compatibility has not been verified yet — ineligible for Fits or Free Return guarantee.",
    requires_drilling: false,
    guarantee_eligible: false,
  };
}
