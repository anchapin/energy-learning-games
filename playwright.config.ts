import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/acceptance",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:4173",
    headless: true,
    // Optional: point at an already-installed Chromium when browser downloads are blocked.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: "npm run build && npm run preview",
    url: "http://localhost:4173",
    reuseExistingServer: false, // always test the current checkout
    timeout: 120_000,
  },
});
