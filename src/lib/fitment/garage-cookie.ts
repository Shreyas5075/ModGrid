import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getServerEnv } from "@/lib/env";
import { constantTimeEqual } from "@/lib/security/tokens";
import type { GarageVehicle } from "@/lib/fitment/types";

export const GARAGE_COOKIE_NAME = "mg_garage";
const MAX_GARAGE_CARS = 5;

function signPayload(b64: string): string {
  const env = getServerEnv();
  return crypto
    .createHmac("sha256", env.GARAGE_COOKIE_SECRET)
    .update(b64)
    .digest("base64url")
    .slice(0, 32);
}

export function encodeGarageCookie(vehicles: GarageVehicle[]): string {
  const trimmed = vehicles.slice(0, MAX_GARAGE_CARS);
  const b64 = Buffer.from(JSON.stringify(trimmed), "utf8").toString("base64url");
  const sig = signPayload(b64);
  return `${b64}.${sig}`;
}

export function decodeGarageCookie(raw: string | undefined): GarageVehicle[] {
  if (!raw) return [];
  const parts = raw.split(".");
  if (parts.length !== 2) return [];
  const [b64, sig] = parts;
  if (!b64 || !sig) return [];
  const expected = signPayload(b64);
  if (!constantTimeEqual(sig, expected)) return [];
  try {
    const parsed = JSON.parse(Buffer.from(b64, "base64url").toString("utf8")) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_GARAGE_CARS) as GarageVehicle[];
  } catch {
    return [];
  }
}

export async function getGarageFromCookies(): Promise<{
  vehicles: GarageVehicle[];
  active: GarageVehicle | null;
}> {
  const store = await cookies();
  const raw = store.get(GARAGE_COOKIE_NAME)?.value;
  const vehicles = decodeGarageCookie(raw);
  const active = vehicles.find((v) => v.is_primary) ?? vehicles[0] ?? null;
  return { vehicles, active };
}
