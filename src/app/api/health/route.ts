import { NextResponse } from "next/server";
import { getBackendMode } from "@/lib/db";
import { isLiveRazorpayConfigured } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    brand: "ModGrid",
    phase: 1,
    backend_mode: getBackendMode(),
    razorpay_mode: isLiveRazorpayConfigured() ? "razorpay_test_or_live_keys" : "mock_test_mode",
    timestamp: new Date().toISOString(),
  });
}
