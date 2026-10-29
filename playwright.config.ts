import { defineConfig, devices } from "@playwright/test";

/**
 * Storefront journey tests. See e2e/README.md.
 * Expects the storefront on E2E_BASE_URL (default http://localhost:3106) and
 * a backend with the seeded e2e products (milk, old-cheese, butter).
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3106",
    trace: "retain-on-failure",
    ...(process.env.E2E_BROWSER_CHANNEL ? { channel: process.env.E2E_BROWSER_CHANNEL } : {}),
  },
  projects: [
    { name: "guest", testMatch: /guest\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    {
      name: "signed-in",
      testMatch: /signed-in\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
