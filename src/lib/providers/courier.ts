import type { PincodeRecord } from "@/lib/types";
import { SEED_PINCODES } from "@/lib/seed/catalog-data";

export interface ServiceabilityResult {
  serviceable: boolean;
  pincode: string;
  city?: string;
  district?: string;
  state?: string;
  cod_allowed: boolean;
  eta_days_min?: number;
  eta_days_max?: number;
  local_install_hub: boolean;
  provider: "stub" | "shiprocket" | "delhivery";
}

export interface CourierProvider {
  checkPincode(pincode: string): Promise<ServiceabilityResult>;
}

/**
 * Stub courier provider backed by seeded Karnataka + metro pincodes.
 * Replace with Shiprocket/Delhivery REST call once COURIER_API_KEY is configured.
 */
export class StubCourierProvider implements CourierProvider {
  constructor(private readonly pincodes: PincodeRecord[] = SEED_PINCODES) {}

  async checkPincode(pincode: string): Promise<ServiceabilityResult> {
    const match = this.pincodes.find((p) => p.pincode === pincode);
    if (match) {
      return {
        serviceable: true,
        pincode: match.pincode,
        city: match.city,
        district: match.district,
        state: match.state,
        cod_allowed: match.cod_allowed,
        eta_days_min: match.eta_days_min,
        eta_days_max: match.eta_days_max,
        local_install_hub: match.local_install_hub,
        provider: "stub",
      };
    }

    // Fallback: allow general Indian pincodes starting 1–8 for demo preview with 5–8 day ETA
    if (/^[1-8][0-9]{5}$/.test(pincode)) {
      return {
        serviceable: true,
        pincode,
        city: "Pan-India Courier Zone (Stub)",
        state: "Other State",
        cod_allowed: false,
        eta_days_min: 5,
        eta_days_max: 8,
        local_install_hub: false,
        provider: "stub",
      };
    }

    return {
      serviceable: false,
      pincode,
      cod_allowed: false,
      local_install_hub: false,
      provider: "stub",
    };
  }
}

export function getCourierProvider(): CourierProvider {
  return new StubCourierProvider();
}
