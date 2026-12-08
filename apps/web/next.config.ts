import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  // e2e собирается в свою папку и не трогает запущенный dev-сервер.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  transpilePackages: ["@carsblock/ui", "@carsblock/contracts"],
  turbopack: { root: fileURLToPath(new URL("../..", import.meta.url)) },
  poweredByHeader: false,
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
};

export default createNextIntlPlugin("./src/shared/i18n/request.ts")(nextConfig);
