import { defineConfig } from "@playwright/test";

// Set PW_BASE_URL (ending in "/") to test a deployed site instead of a local build.
const deployed = process.env.PW_BASE_URL;

export default defineConfig({
  testDir: "tests/acceptance",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: deployed ?? "http://localhost:4173/",
    headless: true,
    // Optional: point at an already-installed Chromium when browser downloads are blocked.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: deployed
    ? undefined
    : {
        command: "npm run build && npm run preview",
        url: "http://localhost:4173",
        reuseExistingServer: false, // always test the current checkout
        timeout: 120_000,
      },
});
