import { describe, expect, it } from "vitest";
import {
  computeShippingPaise,
  isCodEligible,
  splitInclusiveGst,
} from "@/lib/pricing/gst";

describe("splitInclusiveGst", () => {
  it("extracts intra-state CGST + SGST accurately with zero rounding drift", () => {
    const result = splitInclusiveGst({
      inclusivePaise: 149900, // ₹1,499
      gstRate: 18,
      sellerState: "Karnataka",
      placeOfSupplyState: "Karnataka",
    });

    expect(result.is_intra_state).toBe(true);
    expect(result.igst_paise).toBe(0);
    expect(result.taxable_paise + result.cgst_paise + result.sgst_paise).toBe(149900);
    expect(result.cgst_paise + result.sgst_paise).toBe(result.gst_total_paise);
  });

  it("handles odd-paise intra-state split cleanly", () => {
    const result = splitInclusiveGst({
      inclusivePaise: 10001,
      gstRate: 18,
      sellerState: "Karnataka",
      placeOfSupplyState: "karnataka",
    });
    expect(result.taxable_paise + result.cgst_paise + result.sgst_paise).toBe(10001);
    expect(Math.abs(result.sgst_paise - result.cgst_paise)).toBeLessThanOrEqual(1);
  });

  it("charges IGST for inter-state orders", () => {
    const result = splitInclusiveGst({
      inclusivePaise: 279900,
      gstRate: 18,
      sellerState: "Karnataka",
      placeOfSupplyState: "Maharashtra",
    });
    expect(result.is_intra_state).toBe(false);
    expect(result.cgst_paise).toBe(0);
    expect(result.sgst_paise).toBe(0);
    expect(result.taxable_paise + result.igst_paise).toBe(279900);
  });
});

describe("shipping and COD rules", () => {
  it("applies free shipping at or above threshold", () => {
    expect(
      computeShippingPaise({
        subtotalPaise: 199900,
        freeShippingThresholdPaise: 199900,
        flatShippingPaise: 14900,
      }),
    ).toBe(0);
    expect(
      computeShippingPaise({
        subtotalPaise: 150000,
        freeShippingThresholdPaise: 199900,
        flatShippingPaise: 14900,
      }),
    ).toBe(14900);
  });

  it("enforces COD order limit and pincode eligibility", () => {
    expect(
      isCodEligible({
        codEnabled: true,
        codMaxOrderPaise: 499900,
        pincodeCodAllowed: true,
        grandTotalPaise: 499900,
      }).eligible,
    ).toBe(true);

    expect(
      isCodEligible({
        codEnabled: true,
        codMaxOrderPaise: 499900,
        pincodeCodAllowed: true,
        grandTotalPaise: 500000,
      }).eligible,
    ).toBe(false);

    expect(
      isCodEligible({
        codEnabled: true,
        codMaxOrderPaise: 499900,
        pincodeCodAllowed: false,
        grandTotalPaise: 100000,
      }).eligible,
    ).toBe(false);
  });
});
