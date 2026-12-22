export interface GstLineBreakdown {
  inclusive_paise: number;
  taxable_paise: number;
  gst_total_paise: number;
  cgst_paise: number;
  sgst_paise: number;
  igst_paise: number;
  gst_rate: number;
  is_intra_state: boolean;
}

/**
 * Extracts GST from a GST-inclusive INR amount in integer paise.
 * Guarantees: taxable_paise + cgst_paise + sgst_paise + igst_paise === inclusive_paise.
 */
export function splitInclusiveGst(params: {
  inclusivePaise: number;
  gstRate: number;
  sellerState: string;
  placeOfSupplyState: string;
}): GstLineBreakdown {
  const inclusive = Math.max(0, Math.round(params.inclusivePaise));
  const rate = Math.max(0, params.gstRate);
  const isIntraState =
    params.sellerState.trim().toLowerCase() === params.placeOfSupplyState.trim().toLowerCase();

  if (rate === 0 || inclusive === 0) {
    return {
      inclusive_paise: inclusive,
      taxable_paise: inclusive,
      gst_total_paise: 0,
      cgst_paise: 0,
      sgst_paise: 0,
      igst_paise: 0,
      gst_rate: rate,
      is_intra_state: isIntraState,
    };
  }

  const taxable = Math.round((inclusive * 100) / (100 + rate));
  const gstTotal = inclusive - taxable;

  if (isIntraState) {
    const cgst = Math.floor(gstTotal / 2);
    const sgst = gstTotal - cgst;
    return {
      inclusive_paise: inclusive,
      taxable_paise: taxable,
      gst_total_paise: gstTotal,
      cgst_paise: cgst,
      sgst_paise: sgst,
      igst_paise: 0,
      gst_rate: rate,
      is_intra_state: true,
    };
  }

  return {
    inclusive_paise: inclusive,
    taxable_paise: taxable,
    gst_total_paise: gstTotal,
    cgst_paise: 0,
    sgst_paise: 0,
    igst_paise: gstTotal,
    gst_rate: rate,
    is_intra_state: false,
  };
}

export function computeShippingPaise(params: {
  subtotalPaise: number;
  freeShippingThresholdPaise: number;
  flatShippingPaise: number;
}): number {
  if (params.subtotalPaise <= 0) return 0;
  if (params.subtotalPaise >= params.freeShippingThresholdPaise) return 0;
  return params.flatShippingPaise;
}

export function isCodEligible(params: {
  codEnabled: boolean;
  codMaxOrderPaise: number;
  pincodeCodAllowed: boolean;
  grandTotalPaise: number;
}): { eligible: boolean; reason?: string } {
  if (!params.codEnabled) {
    return { eligible: false, reason: "COD is currently disabled." };
  }
  if (!params.pincodeCodAllowed) {
    return { eligible: false, reason: "COD is not available for this pincode." };
  }
  if (params.grandTotalPaise > params.codMaxOrderPaise) {
    return {
      eligible: false,
      reason: `COD is only available on orders up to Rs. ${Math.round(params.codMaxOrderPaise / 100).toLocaleString("en-IN")}.`,
    };
  }
  return { eligible: true };
}
