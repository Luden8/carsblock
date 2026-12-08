import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const testDir = defineBddConfig({ features: "features/*.feature", steps: "steps/*.ts" });

// Свои порты, чтобы прогон не мешал запущенному `pnpm dev`.
export const apiUrl = "http://127.0.0.1:8280";
const webUrl = "http://127.0.0.1:3300";

export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: webUrl, locale: "ru-RU", trace: "retain-on-failure" },
  projects: [
    // Mobile first: телефон идёт первым и считается основным.
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    // @single меняет общее для компании состояние и гоняется только на телефоне.
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, grepInvert: /@single/ },
  ],
  webServer: [
    {
      command: "go run ./cmd/api",
      cwd: "../apps/api",
      env: { APP_ENV: "development", API_ADDR: "127.0.0.1:8280", DATABASE_URL: "" },
      url: `${apiUrl}/healthz`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: "pnpm exec next build && pnpm exec next start -H 127.0.0.1 -p 3300",
      cwd: "../apps/web",
      env: { API_URL: apiUrl, NEXT_DIST_DIR: ".next-e2e", DEMO: "true" },
      url: `${webUrl}/orders/new`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
