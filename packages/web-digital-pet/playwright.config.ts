import { availableParallelism } from "node:os"
import { defineConfig, devices } from "@playwright/test"
import { themeContextOptions } from "./tests/e2e/helpers/theme.ts"

const safari = process.env.PLAYWRIGHT_WEBKIT === "1"

export default defineConfig({
  testDir: "./tests/e2e",
  // Parallelize files only. The service worker cases in web.spec.ts share the server on port 4179.
  fullyParallel: false,
  workers: safari ? 1 : Math.min(4, Math.max(1, Math.floor(availableParallelism() / 2))),
  timeout: 45_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    ...themeContextOptions,
    ...(safari ? devices["iPhone 13"] : {}),
    baseURL: "http://127.0.0.1:4175",
    browserName: safari ? "webkit" : "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions:
      !safari && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
        : {},
  },
  webServer: [
    {
      command: "bun ../web-digital-pet-backend/testing/server.ts",
      url: "http://127.0.0.1:4178/health",
      reuseExistingServer: false,
    },
    {
      command: "node tests/e2e/server.mjs",
      url: "http://127.0.0.1:4175",
      env: { PORT: "4175" },
      reuseExistingServer: false,
    },
    // The service-worker suite changes HTTP responses and counts network traffic.
    {
      command: "node tests/e2e/server.mjs",
      url: "http://127.0.0.1:4179",
      env: { PORT: "4179" },
      reuseExistingServer: false,
    },
    {
      command: "node dist/server.js",
      url: "http://127.0.0.1:4176",
      env: { PORT: "4176", DIGITAL_PET_DATABASE_PATH: "/tmp/digital-pet-browser-tests-absent.sqlite" },
      reuseExistingServer: false,
    },
    {
      command: "node scripts/dev.mjs",
      url: "http://127.0.0.1:4177",
      env: { PORT: "4177", DIGITAL_PET_DATABASE_PATH: "/tmp/digital-pet-browser-tests-absent.sqlite" },
      reuseExistingServer: false,
    },
  ],
})
