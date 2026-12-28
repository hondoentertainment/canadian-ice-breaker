import { defineConfig } from "@playwright/test";

const executablePath = process.env.CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.mjs",
  use: { baseURL: "http://127.0.0.1:4173", launchOptions: { executablePath } },
  webServer: { command: "npm start", url: "http://127.0.0.1:4173", reuseExistingServer: true },
});
