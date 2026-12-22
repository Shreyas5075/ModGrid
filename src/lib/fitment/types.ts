export type FitmentStatus = "verified" | "unverified" | "incompatible";

export interface VehicleMake {
  id: string;
  name: string;
  slug: string;
}

export interface VehicleModel {
  id: string;
  make_id: string;
  name: string;
  slug: string;
  body_style: string;
  demand_profile: "Best-Seller" | "High-Mod" | "Both";
}

export interface VehicleGeneration {
  id: string;
  model_id: string;
  label: string;
  slug: string;
  year_from: number;
  year_to: number | null; // null = Present
  facelift_tag: string | null;
}

export interface VehicleVariant {
  id: string;
  generation_id: string;
  trim_name: string;
  fuel_type: string;
  transmission: string;
  year_from: number;
  year_to: number | null;
}

export interface ProductVehicleFitment {
  id: string;
  product_id: string;
  generation_id: string;
  variant_id: string | null; // null = applies to entire generation
  compatibility_status: FitmentStatus;
  fitment_notes: string;
  requires_drilling: boolean;
  verified_by: string | null;
  verified_at: string | null;
}

export interface GarageVehicle {
  id: string;
  generation_id: string;
  variant_id: string | null;
  year: number;
  nickname: string;
  is_primary: boolean;
  // Resolved display labels
  make_name: string;
  model_name: string;
  generation_label: string;
  variant_name: string | null;
}

export interface VehicleFlatOption {
  generation_id: string;
  make_name: string;
  make_slug: string;
  model_name: string;
  model_slug: string;
  body_style: string;
  demand_profile: "Best-Seller" | "High-Mod" | "Both";
  generation_label: string;
  generation_slug: string;
  year_from: number;
  year_to: number | null;
  variants: Array<{
    id: string;
    trim_name: string;
    fuel_type: string;
    transmission: string;
  }>;
}

export interface FitmentMatchResult {
  status: "fits" | "fits_with_notes" | "universal" | "does_not_fit" | "unverified";
  label: string;
  notes: string;
  requires_drilling: boolean;
  guarantee_eligible: boolean;
}
