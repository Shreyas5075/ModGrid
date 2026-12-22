import { defineConfig, devices } from "@playwright/test";

const port = process.env.PLAYWRIGHT_PORT ?? "3006";
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile-chrome",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: "desktop-chrome",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: process.env.PLAYWRIGHT_SKIP_WEBSERVER
    ? undefined
    : {
        command: `npx next start -H 127.0.0.1 -p ${port}`,
        url: `${baseURL}/api/health`,
        reuseExistingServer: false,
        timeout: 90_000,
        env: {
          NODE_ENV: "production",
          ALLOW_LOCAL_DEMO_STORE: "true",
          ALLOW_TEST_OTP_IN_DEV: "true",
          DEMO_ADMIN_EMAIL: "admin@modgrid.in",
          DEMO_ADMIN_PASSWORD: "modgrid-local-test-pass",
          GARAGE_COOKIE_SECRET: "playwright-garage-secret-32-bytes-minimum!",
          GUEST_ORDER_TOKEN_SECRET: "playwright-order-secret-32-bytes-minimum!!",
          CRON_SECRET: "playwright-cron-secret-32-bytes-min",
          NEXT_PUBLIC_SITE_URL: baseURL,
          NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_modgrid_mock",
          RAZORPAY_KEY_SECRET: "rzp_test_mock_secret_only",
          RAZORPAY_WEBHOOK_SECRET: "rzp_test_webhook_secret_only",
        },
      },
});
