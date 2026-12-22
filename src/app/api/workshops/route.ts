import { NextResponse } from "next/server";
import { getUpcomingDates, listWorkshops, SLOT_WINDOWS } from "@/lib/workshops/store";

export async function GET() {
  return NextResponse.json({
    workshops: listWorkshops(),
    dates: getUpcomingDates(7),
    windows: SLOT_WINDOWS,
  });
}
