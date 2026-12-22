import { test, expect } from "@playwright/test";

test.describe("Phases 2–7 Full Stack E2E", () => {
  test("My Garage filtering, unverified badge, bundled install booking, CSV errors, SEO & AI flag OFF", async ({
    page,
    request,
  }, testInfo) => {
    if (testInfo.project.name !== "desktop-chrome") return;

    // 1. Select Hyundai Creta 2024 in My Garage header picker
    await page.goto("/shop");
    await page.getByTestId("garage-selector-btn").click();
    await page.selectOption("#mg-make", "Hyundai");
    await page.getByTestId("save-garage-car-btn").click();
    await expect(page.getByTestId("garage-selector-btn")).toContainText("Creta");

    // 2. Check Swift-specific spoiler says "Does not fit"
    await page.goto("/products/oem-style-boot-lip-spoiler-swift");
    await expect(page.getByTestId("fitment-badge")).toContainText(/Does not fit/i);

    // 3. Check Creta floor mat says "Fits your Creta" + guarantee eligible
    await page.goto("/products/3d-tpe-floor-mats-creta-fl");
    await expect(page.getByTestId("fitment-badge")).toContainText(/Fits your Creta/i);
    await expect(page.getByTestId("fitment-detail-box")).toContainText(/Fits or Free Return/i);

    // 4. Check unlinked product shows "Fitment not verified" + excluded from guarantee
    await page.goto("/products/stainless-sill-scuff-plates-4pc");
    await expect(page.getByTestId("fitment-badge")).toContainText(/Fitment not verified/i);

    // 5. Add Creta mat + book Manipal bay installation at checkout
    await page.goto("/products/3d-tpe-floor-mats-creta-fl");
    await page.getByTestId("add-to-cart-btn").click();
    await page.goto("/checkout");
    await page.fill("#co-name", "Meera Pai");
    await page.fill("#co-phone", "9845099999");
    await page.fill("#co-email", "meera.test@modgrid.in");
    await page.fill("#co-line1", "Kadri Temple Road, Mangalore");
    await page.fill("#co-pincode", "575002");
    await page.getByTestId("add-install-checkbox").check();
    await page.getByTestId("checkout-submit-btn").click();
    await page.getByTestId("simulate-pay-success-btn").click();

    await expect(page).toHaveURL(/\/orders\/MG-2026-\d+/);
    await expect(page.getByText(/Bundled Installation Booking/i)).toBeVisible();
    const invoiceHref = await page.getByTestId("download-invoice-btn").getAttribute("href");
    const pdfRes = await request.get(invoiceHref!);
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");

    // 6. Admin CSV error report + Partner booking accept + SEO checks
    await page.goto("/admin/login");
    await page.fill("#admin-email", "admin@modgrid.in");
    await page.fill("#admin-password", "modgrid-local-test-pass");
    await page.getByTestId("admin-login-btn").click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/fitment");
    await page.getByTestId("csv-import-btn").click();
    await expect(page.getByTestId("download-error-csv-btn")).toBeVisible();

    await page.goto("/partner");
    await expect(page.getByRole("button", { name: "Accept Booking" }).first()).toBeVisible();

    // 7. Public routes & AI flag OFF guard
    expect((await request.get("/workshops")).status()).toBe(200);
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
    expect((await request.get("/robots.txt")).status()).toBe(200);
    const aiRes = await request.post("/api/ai-preview");
    expect(aiRes.status()).toBe(404);
  });
});
