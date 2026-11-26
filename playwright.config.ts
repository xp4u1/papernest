import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: ".env.test.local", quiet: true });

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // CI runs the standalone build prepared in a previous step (see e2e.yml)
    command: process.env.CI ? "node .next/standalone/server.js" : "pnpm dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    env: { HOSTNAME: "0.0.0.0", PORT: "3000" },
    timeout: 120_000,
  },
});
