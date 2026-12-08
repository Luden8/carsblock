import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: { alias: { "@": src } },
        test: {
          name: "unit",
          environment: "jsdom",
          globals: true,
          setupFiles: ["./vitest.setup.ts"],
          include: ["src/**/*.test.{ts,tsx}"],
        },
      },
      {
        plugins: [storybookTest({ configDir: ".storybook" })],
        // Без этого на чистой машине Vite находит их по ходу прогона, перезагружается и роняет тесты.
        optimizeDeps: {
          include: [
            "@carsblock/ui > class-variance-authority",
            "@carsblock/ui > clsx",
            "@carsblock/ui > downshift",
            "@carsblock/ui > lucide-react",
            "@carsblock/ui > tailwind-merge",
            "@dnd-kit/core",
            "@dnd-kit/sortable",
            "@dnd-kit/utilities",
            "leaflet",
            "next-intl",
            "next/link",
          ],
        },
        resolve: { alias: { "@": src } },
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
