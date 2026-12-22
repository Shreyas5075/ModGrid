import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { OrderWithDetails, StoreSettings } from "@/lib/types";
import type { InstallBooking } from "@/lib/workshops/store";

function money(paise: number): string {
  return `INR ${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function generateGstInvoicePdf(
  order: OrderWithDetails,
  settings: StoreSettings,
  booking?: InstallBooking | null,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const dark = rgb(0.07, 0.09, 0.11);
  const muted = rgb(0.35, 0.4, 0.47);
  const accent = rgb(1.0, 0.384, 0.141);
  const rule = rgb(0.84, 0.87, 0.9);
  const lightBg = rgb(0.95, 0.96, 0.97);

  let y = 800;

  // Header bar
  page.drawRectangle({ x: 0, y: 760, width: 595.28, height: 82, color: dark });
  page.drawText("MODGRID", { x: 40, y: 800, size: 22, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("Every mod, mapped to your car.", {
    x: 40,
    y: 782,
    size: 9,
    font,
    color: rgb(0.75, 0.78, 0.82),
  });
  page.drawText("TAX INVOICE", { x: 445, y: 802, size: 14, font: fontBold, color: accent });
  page.drawText(`ORIGINAL FOR RECIPIENT`, {
    x: 445,
    y: 785,
    size: 7,
    font,
    color: rgb(0.8, 0.83, 0.87),
  });

  y = 735;

  // Seller & Invoice Meta
  page.drawText("SOLD BY", { x: 40, y, size: 8, font: fontBold, color: muted });
  page.drawText("INVOICE DETAILS", { x: 340, y, size: 8, font: fontBold, color: muted });
  y -= 15;
  page.drawText(settings.seller_legal_name, { x: 40, y, size: 10, font: fontBold, color: dark });
  page.drawText(`Invoice #: ${order.invoice_number ?? "PENDING"}`, {
    x: 340,
    y,
    size: 9,
    font: fontBold,
    color: dark,
  });
  y -= 13;
  page.drawText(settings.seller_address.slice(0, 58), { x: 40, y, size: 8.5, font, color: muted });
  page.drawText(`Order #: ${order.order_number}`, { x: 340, y, size: 9, font, color: dark });
  y -= 13;
  page.drawText(`GSTIN: ${settings.seller_gstin}  |  State: ${settings.seller_state} (${settings.seller_state_code})`, {
    x: 40,
    y,
    size: 8.5,
    font,
    color: dark,
  });
  page.drawText(`Date: ${order.created_at.slice(0, 10)}`, { x: 340, y, size: 9, font, color: muted });
  y -= 13;
  page.drawText(`Payment: ${order.payment_method.toUpperCase()} (${order.payment_status.toUpperCase()})`, {
    x: 340,
    y,
    size: 8.5,
    font,
    color: dark,
  });

  y -= 28;
  page.drawLine({ start: { x: 40, y }, end: { x: 555, y }, thickness: 1, color: rule });
  y -= 18;

  // Ship / Bill to
  const addr = order.shipping_address;
  page.drawText("BILL & SHIP TO", { x: 40, y, size: 8, font: fontBold, color: muted });
  page.drawText("PLACE OF SUPPLY", { x: 340, y, size: 8, font: fontBold, color: muted });
  y -= 14;
  page.drawText(addr.recipient_name, { x: 40, y, size: 10, font: fontBold, color: dark });
  page.drawText(order.place_of_supply_state, { x: 340, y, size: 10, font: fontBold, color: dark });
  y -= 13;
  page.drawText(`${addr.line1}${addr.line2 ? `, ${addr.line2}` : ""}`.slice(0, 56), {
    x: 40,
    y,
    size: 8.5,
    font,
    color: muted,
  });
  const isIntra =
    settings.seller_state.trim().toLowerCase() === order.place_of_supply_state.trim().toLowerCase();
  page.drawText(isIntra ? "Intra-State (CGST + SGST)" : "Inter-State (IGST)", {
    x: 340,
    y,
    size: 8.5,
    font,
    color: muted,
  });
  y -= 13;
  page.drawText(`${addr.city}, ${addr.state} - ${addr.pincode}  |  ${addr.phone}`, {
    x: 40,
    y,
    size: 8.5,
    font,
    color: dark,
  });

  y -= 26;

  // Line items table header
  page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 22, color: lightBg });
  page.drawText("Item / SKU", { x: 46, y: y + 4, size: 8, font: fontBold, color: dark });
  page.drawText("HSN", { x: 245, y: y + 4, size: 8, font: fontBold, color: dark });
  page.drawText("Qty", { x: 288, y: y + 4, size: 8, font: fontBold, color: dark });
  page.drawText("Taxable", { x: 318, y: y + 4, size: 8, font: fontBold, color: dark });
  page.drawText(isIntra ? "CGST+SGST" : "IGST", { x: 392, y: y + 4, size: 8, font: fontBold, color: dark });
  page.drawText("Line Total", { x: 482, y: y + 4, size: 8, font: fontBold, color: dark });
  y -= 20;

  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  for (const item of order.items) {
    if (y < 140) break;
    totalTaxable += item.taxable_paise;
    totalCgst += item.cgst_paise;
    totalSgst += item.sgst_paise;
    totalIgst += item.igst_paise;

    const titleLine = item.title_snapshot.slice(0, 38);
    page.drawText(titleLine, { x: 46, y, size: 8.5, font: fontBold, color: dark });
    page.drawText(item.hsn_code, { x: 245, y, size: 8, font, color: dark });
    page.drawText(String(item.qty), { x: 292, y, size: 8, font, color: dark });
    page.drawText(money(item.taxable_paise), { x: 314, y, size: 7.5, font, color: dark });
    const taxStr = isIntra
      ? `${money(item.cgst_paise + item.sgst_paise)} (${item.gst_rate}%)`
      : `${money(item.igst_paise)} (${item.gst_rate}%)`;
    page.drawText(taxStr, { x: 386, y, size: 7, font, color: muted });
    page.drawText(money(item.line_total_paise), { x: 478, y, size: 8, font: fontBold, color: dark });

    y -= 11;
    page.drawText(`${item.sku_snapshot} · ${item.variant_label_snapshot}`.slice(0, 46), {
      x: 46,
      y,
      size: 7.2,
      font,
      color: muted,
    });
    y -= 15;
    page.drawLine({ start: { x: 40, y: y + 6 }, end: { x: 555, y: y + 6 }, thickness: 0.5, color: rule });
  }

  // Installation Service row (SAC 998729)
  if (booking) {
    totalTaxable += booking.taxable_paise;
    totalCgst += booking.cgst_paise;
    totalSgst += booking.sgst_paise;
    totalIgst += booking.igst_paise;

    page.drawText(`Installation: ${booking.workshop_city} Bay`.slice(0, 38), {
      x: 46,
      y,
      size: 8.5,
      font: fontBold,
      color: dark,
    });
    page.drawText(booking.sac_code, { x: 245, y, size: 8, font, color: dark });
    page.drawText("1", { x: 292, y, size: 8, font, color: dark });
    page.drawText(money(booking.taxable_paise), { x: 314, y, size: 7.5, font, color: dark });
    const bkTaxStr = isIntra
      ? `${money(booking.cgst_paise + booking.sgst_paise)} (18%)`
      : `${money(booking.igst_paise)} (18%)`;
    page.drawText(bkTaxStr, { x: 386, y, size: 7, font, color: muted });
    page.drawText(money(booking.price_paise), { x: 478, y, size: 8, font: fontBold, color: dark });
    y -= 11;
    page.drawText(`${booking.scheduled_date} · ${booking.window_label} (SAC 998729)`, {
      x: 46,
      y,
      size: 7.2,
      font,
      color: muted,
    });
    y -= 16;
  }

  // Shipping row if any
  if (order.shipping_paise > 0) {
    page.drawText("Shipping & Handling (SAC 996812)", { x: 46, y, size: 8.5, font, color: dark });
    page.drawText("9968", { x: 245, y, size: 8, font, color: dark });
    page.drawText("1", { x: 292, y, size: 8, font, color: dark });
    page.drawText(money(order.shipping_paise), { x: 478, y, size: 8, font: fontBold, color: dark });
    y -= 20;
  }

  y -= 8;

  // Totals box
  page.drawRectangle({ x: 330, y: y - 92, width: 225, height: 102, color: lightBg });
  page.drawText("Taxable Value (Items):", { x: 342, y: y - 6, size: 8.5, font, color: muted });
  page.drawText(money(totalTaxable), { x: 470, y: y - 6, size: 8.5, font, color: dark });

  if (isIntra) {
    page.drawText("CGST:", { x: 342, y: y - 22, size: 8.5, font, color: muted });
    page.drawText(money(totalCgst), { x: 470, y: y - 22, size: 8.5, font, color: dark });
    page.drawText("SGST:", { x: 342, y: y - 38, size: 8.5, font, color: muted });
    page.drawText(money(totalSgst), { x: 470, y: y - 38, size: 8.5, font, color: dark });
  } else {
    page.drawText("IGST:", { x: 342, y: y - 22, size: 8.5, font, color: muted });
    page.drawText(money(totalIgst), { x: 470, y: y - 22, size: 8.5, font, color: dark });
  }

  page.drawText("Shipping:", { x: 342, y: y - 54, size: 8.5, font, color: muted });
  page.drawText(money(order.shipping_paise), { x: 470, y: y - 54, size: 8.5, font, color: dark });

  page.drawLine({ start: { x: 342, y: y - 64 }, end: { x: 542, y: y - 64 }, thickness: 0.75, color: rule });
  page.drawText("GRAND TOTAL (Incl. GST):", { x: 342, y: y - 80, size: 9, font: fontBold, color: dark });
  page.drawText(money(order.grand_total_paise), { x: 468, y: y - 80, size: 9.5, font: fontBold, color: accent });

  // Footer disclaimers
  page.drawText(
    "This is a computer-generated GST tax invoice for a Phase 1 test/demo storefront.",
    { x: 40, y: 68, size: 7.5, font, color: muted },
  );
  page.drawText(
    "Verify GSTIN, HSN codes, and tax slabs with a Chartered Accountant prior to live commercial billing.",
    { x: 40, y: 56, size: 7.5, font, color: muted },
  );
  page.drawText(
    "Road-legal tags are informational only; confirm local Karnataka / state RTO norms before installation.",
    { x: 40, y: 44, size: 7.5, font, color: muted },
  );

  return pdf.save();
}
