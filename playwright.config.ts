import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4321/auroragallardo/",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node_modules/.bin/astro dev --host 127.0.0.1",
    url: "http://127.0.0.1:4321/auroragallardo/",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
