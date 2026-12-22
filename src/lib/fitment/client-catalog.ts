import {
  SEED_VEHICLE_GENERATIONS,
  SEED_VEHICLE_MAKES,
  SEED_VEHICLE_MODELS,
  SEED_VEHICLE_VARIANTS,
} from "@/lib/seed/vehicles-data";
import type { VehicleFlatOption } from "@/lib/fitment/types";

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
