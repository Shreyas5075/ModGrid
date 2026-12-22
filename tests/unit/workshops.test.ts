import { describe, expect, it } from "vitest";
import {
  ALLOWED_BOOKING_TRANSITIONS,
  listWorkshops,
} from "@/lib/workshops/store";

describe("Phase 3 workshops & booking lifecycle", () => {
  it("seeds 3 launch corridor demo workshops under SAC 998729", () => {
    const ws = listWorkshops();
    expect(ws.length).toBe(3);
    expect(ws.map((w) => w.city)).toEqual(["Manipal", "Udupi", "Mangalore"]);
    for (const w of ws) {
      expect(w.sac_code).toBe("998729");
      expect(w.gst_rate).toBe(18);
      expect(w.is_demo).toBe(true);
    }
  });

  it("enforces valid partner booking transitions", () => {
    expect(ALLOWED_BOOKING_TRANSITIONS.assigned).toContain("accepted");
    expect(ALLOWED_BOOKING_TRANSITIONS.accepted).toContain("completed");
    expect(ALLOWED_BOOKING_TRANSITIONS.completed).toEqual([]);
  });
});
