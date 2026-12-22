import { NextResponse } from "next/server";
import { listVehicleFlatOptions } from "@/lib/fitment/store";

export async function GET() {
  return NextResponse.json({ vehicles: listVehicleFlatOptions() });
}
