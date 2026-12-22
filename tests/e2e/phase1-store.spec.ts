import { test, expect } from "@playwright/test";

test.describe("Phase 1 Core Store E2E", () => {
  test("browse, add to cart, complete Razorpay test payment, download GST PDF, verify admin sees order", async ({
    page,
    request,
    browserName,
  }, testInfo) => {
    // 1. Home
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /every mod/i })).toBeVisible();

    // 2. Shop + Search
    await page.goto("/shop?q=Swift");
    await expect(page.getByText(/OEM-Style Boot Lip Spoiler/i)).toBeVisible();

    // 3. Product Page + Add to cart
    await page.getByText(/OEM-Style Boot Lip Spoiler/i).first().click();
    await expect(page.getByTestId("add-to-cart-btn")).toBeVisible();
    await page.getByTestId("add-to-cart-btn").click();
    await expect(page.getByTestId("cart-badge")).toHaveText("1");

    // 4. Cart -> Checkout
    await page.goto("/cart");
    await expect(page.getByText(/OEM-Style Boot Lip Spoiler/i)).toBeVisible();
    await page.getByTestId("proceed-checkout-btn").click();

    // 5. Fill Manipal address (intra-state Karnataka CGST+SGST)
    await page.fill("#co-name", "Aarav Shetty");
    await page.fill("#co-phone", "9845012345");
    await page.fill("#co-email", "aarav.test@modgrid.in");
    await page.fill("#co-line1", "Flat 402, Tiger Circle Road, Eshwar Nagar");
    await page.fill("#co-pincode", "576104");
    await page.getByTestId("checkout-submit-btn").click();

    // 6. Razorpay Test Mode Simulator
    await expect(page.getByTestId("simulate-pay-success-btn")).toBeVisible();
    await page.getByTestId("simulate-pay-success-btn").click();

    // 7. Order Tracking Page + GST Invoice PDF check
    await expect(page).toHaveURL(/\/orders\/MG-2026-\d+/);
    const trackingUrl = page.url();
    const orderNumber = trackingUrl.match(/MG-2026-\d+/)?.[0];
    expect(orderNumber).toBeTruthy();
    await expect(page.getByText("Order CONFIRMED · Payment PAID")).toBeVisible();

    // Guest link WITHOUT token must be blocked
    const untokened = await page.request.get(`/orders/${orderNumber}`);
    const untokenedBody = await untokened.text();
    expect(untokenedBody).toContain("Protected Order Link");

    // Invoice PDF with token must succeed
    const invoiceHref = await page.getByTestId("download-invoice-btn").getAttribute("href");
    expect(invoiceHref).toBeTruthy();
    const pdfRes = await request.get(invoiceHref!);
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");

    // 8. Admin login & verify order + legal guardrail + product creation (run full mutation on desktop only to stay clean)
    if (testInfo.project.name === "desktop-chrome") {
      await page.goto("/admin/login");
      await page.fill("#admin-email", "admin@modgrid.in");
      await page.fill("#admin-password", "modgrid-local-test-pass");
      await page.getByTestId("admin-login-btn").click();
      await expect(page).toHaveURL(/\/admin$/);

      await page.goto("/admin/orders");
      await expect(page.getByText(orderNumber!)).toBeVisible();

      await page.goto("/admin/products");
      await page.getByTestId("toggle-add-product-btn").click();
      await page.fill("#p-title", "Police Siren Flasher Kit");
      await page.fill("#p-desc", "Testing legal guardrail rejection for banned category");
      await page.fill("#p-sku", `MG-BAN-${Date.now().toString().slice(-4)}`);
      await page.getByTestId("save-product-btn").click();
      await expect(page.getByText(/Blocked restricted item keywords detected/i)).toBeVisible();

      // Now create valid product with uploaded PNG buffer
      await page.fill("#p-title", `Playwright Test Trim ${Date.now().toString().slice(-4)}`);
      await page.fill("#p-desc", "Valid bolt-on stainless interior trim for E2E verification.");
      await page.fill("#p-sku", `MG-TST-${Date.now().toString().slice(-5)}`);
      const onePxPng = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64",
      );
      await page.setInputFiles("#p-img-file", {
        name: "demo.png",
        mimeType: "image/png",
        buffer: onePxPng,
      });
      await expect(page.getByText(/EXIF metadata/i)).toBeVisible();
      await page.getByTestId("save-product-btn").click();
      await expect(page.getByText(/Created "Playwright Test Trim/i)).toBeVisible();
    }

    void browserName;
  });

  test("road-legal guide renders all statuses and disclaimer", async ({ page }) => {
    await page.goto("/legal-guide");
    await expect(page.getByRole("heading", { name: /Road Legal/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Needs RTO Approval/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Off-Road Only/i })).toBeVisible();
    await expect(page.getByText(/not legal advice or a guarantee/i)).toBeVisible();
  });
});
